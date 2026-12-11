import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parseCliArgs(argv) {
  let cliHost = null;
  let cliPort = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--host' && i + 1 < argv.length) {
      cliHost = argv[++i];
    } else if (arg.startsWith('--host=')) {
      cliHost = arg.slice('--host='.length);
    } else if (arg === '--port' && i + 1 < argv.length) {
      cliPort = argv[++i];
    } else if (arg.startsWith('--port=')) {
      cliPort = arg.slice('--port='.length);
    }
  }
  return { cliHost, cliPort };
}

const { cliHost, cliPort } = parseCliArgs(process.argv.slice(2));
const HOST = cliHost || process.env.HOST || '0.0.0.0';
const PORT = Number.parseInt(cliPort || process.env.PORT || '3000', 10) || 3000;
const DIST_DIR = path.resolve(__dirname, 'dist');
const MAX_BODY_BYTES = 1024 * 1024;
const MAX_CODE_CHARS = 100_000;
const MAX_STDIN_CHARS = 50_000;
const MAX_OUTPUT_BYTES = 512 * 1024;
const COMPILE_TIMEOUT_MS = 10_000;
const RUN_TIMEOUT_MS = 5_000;
const SESSION_TTL_DAYS = 7;
const PBKDF2_ITERATIONS = 260_000;

const VALID_LANGUAGES = new Set(['java', 'python', 'cpp', 'c']);
const VALID_PROGRESS_STATUSES = new Set(['not_started', 'in_progress', 'completed']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

function canRunCommand(cmd, args) {
  try {
    const res = spawnSync(cmd, args, { stdio: 'ignore', timeout: 3000 });
    return res.status === 0;
  } catch {
    return false;
  }
}

function shouldDelegateToPython() {
  if (process.env.FORCE_NODE_SERVER === '1') {
    return null;
  }
  const hasAppPy = fs.existsSync(path.join(__dirname, 'app.py'));
  if (!hasAppPy) return null;

  if (canRunCommand('gunicorn', ['--version']) && canRunCommand('python3', ['-c', 'import flask'])) {
    return { cmd: 'gunicorn', args: ['--config', 'gunicorn.conf.py', 'app:app'] };
  }
  if (canRunCommand('python3', ['-c', 'import flask'])) {
    return { cmd: 'python3', args: ['app.py', '--host', HOST, '--port', String(PORT)] };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Storage Layer (node:sqlite on Node >= 22.5, atomic JSON store fallback)
// ---------------------------------------------------------------------------

function resolveWritableDataPath(preferredRelative, fallbackFilename) {
  const candidates = [];
  if (process.env.DATABASE_PATH && process.env.DATABASE_PATH.trim()) {
    candidates.push(path.resolve(__dirname, process.env.DATABASE_PATH.trim()));
  }
  candidates.push(path.resolve(__dirname, preferredRelative));
  candidates.push(path.join(os.tmpdir(), 'nadi-data', fallbackFilename));

  for (const candidate of candidates) {
    try {
      fs.mkdirSync(path.dirname(candidate), { recursive: true });
      fs.accessSync(path.dirname(candidate), fs.constants.W_OK);
      return candidate;
    } catch {
      // Try next writable location
    }
  }
  return path.join(os.tmpdir(), fallbackFilename);
}

function nowIso() {
  return new Date().toISOString();
}

function futureIsoDays(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidEmail(email) {
  return Boolean(email && email.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email));
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, 32, 'sha256').toString('hex');
  return `pbkdf2:sha256:${PBKDF2_ITERATIONS}$${salt}$${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [header, salt, expectedHex] = parts;
  const headerParts = header.split(':');
  if (headerParts[0] !== 'pbkdf2' || headerParts[1] !== 'sha256') return false;
  const iterations = Number.parseInt(headerParts[2] || String(PBKDF2_ITERATIONS), 10);
  if (!iterations || !salt || !expectedHex) return false;
  try {
    const actual = crypto.pbkdf2Sync(password, salt, iterations, expectedHex.length / 2, 'sha256');
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function serializeUser(row) {
  return {
    id: row.id,
    email: row.email,
    display_name: row.display_name,
    vivid_ambient: Boolean(row.vivid_ambient),
    last_algorithm_id: row.last_algorithm_id || 'array-bubble-sort',
    last_practice_target: row.last_practice_target || '',
    last_language: row.last_language || 'java',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function serializeSnippet(row) {
  return {
    id: row.id,
    title: row.title,
    target_ds: row.target_ds,
    language: row.language,
    code: row.code,
    stdin_text: row.stdin_text || '',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function serializeProgress(row) {
  return {
    id: row.id,
    algorithm_id: row.algorithm_id,
    ds_id: row.ds_id,
    status: row.status,
    bookmarked: Boolean(row.bookmarked),
    last_step_index: row.last_step_index || 0,
    updated_at: row.updated_at,
  };
}

function serializeHistory(row) {
  return {
    id: row.id,
    language: row.language,
    target_ds: row.target_ds,
    mode: row.mode,
    status: row.status,
    execution_ms: row.execution_ms || 0,
    output_preview: row.output_preview || '',
    error_message: row.error_message || '',
    created_at: row.created_at,
  };
}

async function createStore() {
  try {
    const sqlite = await import('node:sqlite');
    const dbPath = resolveWritableDataPath('data/nadi.db', 'nadi.db');
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        display_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        vivid_ambient INTEGER NOT NULL DEFAULT 0,
        last_algorithm_id TEXT NOT NULL DEFAULT 'array-bubble-sort',
        last_practice_target TEXT NOT NULL DEFAULT '',
        last_language TEXT NOT NULL DEFAULT 'java',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS saved_snippets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        target_ds TEXT NOT NULL DEFAULT 'normal',
        language TEXT NOT NULL,
        code TEXT NOT NULL,
        stdin_text TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS learning_progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        algorithm_id TEXT NOT NULL,
        ds_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'not_started',
        bookmarked INTEGER NOT NULL DEFAULT 0,
        last_step_index INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, algorithm_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS execution_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        language TEXT NOT NULL,
        target_ds TEXT NOT NULL DEFAULT 'general',
        mode TEXT NOT NULL DEFAULT 'run',
        status TEXT NOT NULL DEFAULT 'completed',
        execution_ms INTEGER NOT NULL DEFAULT 0,
        output_preview TEXT NOT NULL DEFAULT '',
        error_message TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
      CREATE INDEX IF NOT EXISTS idx_snippets_user_updated ON saved_snippets(user_id, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_progress_user ON learning_progress(user_id, algorithm_id);
      CREATE INDEX IF NOT EXISTS idx_history_user_created ON execution_history(user_id, created_at DESC);
    `);

    return {
      backendType: 'sqlite',
      getUserByEmail(email) {
        return db.prepare('SELECT * FROM users WHERE email = ?').get(normalizeEmail(email)) || null;
      },
      createUser(email, displayName, passwordHash) {
        const ts = nowIso();
        const info = db
          .prepare(
            `INSERT INTO users (email, display_name, password_hash, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?)`
          )
          .run(normalizeEmail(email), displayName.trim().slice(0, 60) || 'Learner', passwordHash, ts, ts);
        const row = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
        return serializeUser(row);
      },
      updateUserPreferences(userId, fields) {
        const assignments = [];
        const params = [];
        if (fields.vivid_ambient !== undefined) {
          assignments.push('vivid_ambient = ?');
          params.push(fields.vivid_ambient ? 1 : 0);
        }
        if (fields.last_algorithm_id !== undefined) {
          assignments.push('last_algorithm_id = ?');
          params.push(fields.last_algorithm_id);
        }
        if (fields.last_practice_target !== undefined) {
          assignments.push('last_practice_target = ?');
          params.push(fields.last_practice_target);
        }
        if (fields.last_language !== undefined) {
          assignments.push('last_language = ?');
          params.push(fields.last_language);
        }
        if (fields.display_name !== undefined) {
          assignments.push('display_name = ?');
          params.push(fields.display_name);
        }
        assignments.push('updated_at = ?');
        params.push(nowIso(), userId);
        db.prepare(`UPDATE users SET ${assignments.join(', ')} WHERE id = ?`).run(...params);
        const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
        return row ? serializeUser(row) : null;
      },
      issueSession(userId) {
        const rawToken = crypto.randomBytes(32).toString('base64url');
        db.prepare(
          `INSERT INTO sessions (user_id, token_hash, expires_at, created_at)
           VALUES (?, ?, ?, ?)`
        ).run(userId, hashToken(rawToken), futureIsoDays(SESSION_TTL_DAYS), nowIso());
        return rawToken;
      },
      getSessionUser(rawToken) {
        const th = hashToken(rawToken);
        const row = db
          .prepare(
            `SELECT u.*, s.expires_at
             FROM sessions s
             JOIN users u ON u.id = s.user_id
             WHERE s.token_hash = ?`
          )
          .get(th);
        if (!row) return null;
        if (row.expires_at < nowIso()) {
          db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(th);
          return null;
        }
        return serializeUser(row);
      },
      revokeSession(rawToken) {
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
      },
      listSnippets(userId, targetDs, language) {
        let query = 'SELECT * FROM saved_snippets WHERE user_id = ?';
        const params = [userId];
        if (targetDs) {
          query += ' AND target_ds = ?';
          params.push(targetDs);
        }
        if (language) {
          query += ' AND language = ?';
          params.push(language);
        }
        query += ' ORDER BY updated_at DESC, id DESC';
        return db.prepare(query).all(...params).map(serializeSnippet);
      },
      createSnippet(userId, { title, target_ds, language, code, stdin_text }) {
        const ts = nowIso();
        const info = db
          .prepare(
            `INSERT INTO saved_snippets (user_id, title, target_ds, language, code, stdin_text, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(userId, title, target_ds, language, code, stdin_text, ts, ts);
        const row = db
          .prepare('SELECT * FROM saved_snippets WHERE id = ? AND user_id = ?')
          .get(info.lastInsertRowid, userId);
        return serializeSnippet(row);
      },
      getSnippet(userId, snippetId) {
        const row = db
          .prepare('SELECT * FROM saved_snippets WHERE id = ? AND user_id = ?')
          .get(snippetId, userId);
        return row ? serializeSnippet(row) : null;
      },
      updateSnippet(userId, snippetId, fields) {
        const existing = db
          .prepare('SELECT * FROM saved_snippets WHERE id = ? AND user_id = ?')
          .get(snippetId, userId);
        if (!existing) return null;
        const assignments = [];
        const params = [];
        for (const key of ['title', 'target_ds', 'language', 'code', 'stdin_text']) {
          if (fields[key] !== undefined) {
            assignments.push(`${key} = ?`);
            params.push(fields[key]);
          }
        }
        assignments.push('updated_at = ?');
        params.push(nowIso(), snippetId, userId);
        db.prepare(`UPDATE saved_snippets SET ${assignments.join(', ')} WHERE id = ? AND user_id = ?`).run(...params);
        const row = db
          .prepare('SELECT * FROM saved_snippets WHERE id = ? AND user_id = ?')
          .get(snippetId, userId);
        return row ? serializeSnippet(row) : null;
      },
      deleteSnippet(userId, snippetId) {
        const info = db
          .prepare('DELETE FROM saved_snippets WHERE id = ? AND user_id = ?')
          .run(snippetId, userId);
        return info.changes > 0;
      },
      listProgress(userId) {
        return db
          .prepare('SELECT * FROM learning_progress WHERE user_id = ? ORDER BY updated_at DESC')
          .all(userId)
          .map(serializeProgress);
      },
      upsertProgress(userId, { algorithm_id, ds_id, status, bookmarked, last_step_index }) {
        const existing = db
          .prepare('SELECT * FROM learning_progress WHERE user_id = ? AND algorithm_id = ?')
          .get(userId, algorithm_id);
        const ts = nowIso();
        if (existing) {
          const nextStatus = status !== undefined ? status : existing.status;
          const nextBookmarked = bookmarked !== undefined ? (bookmarked ? 1 : 0) : existing.bookmarked;
          const nextStep = last_step_index !== undefined ? Math.max(0, last_step_index) : existing.last_step_index;
          const nextDs = ds_id || existing.ds_id;
          db.prepare(
            `UPDATE learning_progress
             SET ds_id = ?, status = ?, bookmarked = ?, last_step_index = ?, updated_at = ?
             WHERE id = ? AND user_id = ?`
          ).run(nextDs, nextStatus, nextBookmarked, nextStep, ts, existing.id, userId);
        } else {
          db.prepare(
            `INSERT INTO learning_progress (user_id, algorithm_id, ds_id, status, bookmarked, last_step_index, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run(
            userId,
            algorithm_id,
            ds_id,
            status || 'in_progress',
            bookmarked ? 1 : 0,
            Math.max(0, last_step_index || 0),
            ts
          );
        }
        const row = db
          .prepare('SELECT * FROM learning_progress WHERE user_id = ? AND algorithm_id = ?')
          .get(userId, algorithm_id);
        return serializeProgress(row);
      },
      listHistory(userId, limit) {
        const safeLimit = Math.max(1, Math.min(100, limit || 25));
        return db
          .prepare('SELECT * FROM execution_history WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?')
          .all(userId, safeLimit)
          .map(serializeHistory);
      },
      recordHistory(userId, { language, target_ds, mode, status, execution_ms, output_preview, error_message }) {
        const ts = nowIso();
        const info = db
          .prepare(
            `INSERT INTO execution_history
             (user_id, language, target_ds, mode, status, execution_ms, output_preview, error_message, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            userId,
            language,
            target_ds,
            mode,
            status,
            Math.max(0, execution_ms || 0),
            String(output_preview || '').slice(0, 600),
            String(error_message || '').slice(0, 600),
            ts
          );
        const row = db
          .prepare('SELECT * FROM execution_history WHERE id = ? AND user_id = ?')
          .get(info.lastInsertRowid, userId);
        return serializeHistory(row);
      },
      clearHistory(userId) {
        const info = db.prepare('DELETE FROM execution_history WHERE user_id = ?').run(userId);
        return info.changes;
      },
    };
  } catch {
    // Fallback atomic JSON store when node:sqlite is unavailable (e.g., Node 20)
    const storePath = resolveWritableDataPath('data/nadi-store.json', 'nadi-store.json');
    let state = {
      nextIds: { users: 1, sessions: 1, snippets: 1, progress: 1, history: 1 },
      users: [],
      sessions: [],
      saved_snippets: [],
      learning_progress: [],
      execution_history: [],
    };
    if (fs.existsSync(storePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'));
        if (parsed && Array.isArray(parsed.users)) {
          state = parsed;
        }
      } catch {
        // Start clean on corrupted JSON
      }
    }
    const flush = () => {
      try {
        const tmp = `${storePath}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(state), 'utf8');
        fs.renameSync(tmp, storePath);
      } catch {
        // Ignore non-fatal flush errors
      }
    };

    return {
      backendType: 'json',
      getUserByEmail(email) {
        const target = normalizeEmail(email);
        return state.users.find((u) => u.email === target) || null;
      },
      createUser(email, displayName, passwordHash) {
        const ts = nowIso();
        const user = {
          id: state.nextIds.users++,
          email: normalizeEmail(email),
          display_name: displayName.trim().slice(0, 60) || 'Learner',
          password_hash: passwordHash,
          vivid_ambient: 0,
          last_algorithm_id: 'array-bubble-sort',
          last_practice_target: '',
          last_language: 'java',
          created_at: ts,
          updated_at: ts,
        };
        state.users.push(user);
        flush();
        return serializeUser(user);
      },
      updateUserPreferences(userId, fields) {
        const user = state.users.find((u) => u.id === userId);
        if (!user) return null;
        if (fields.vivid_ambient !== undefined) user.vivid_ambient = fields.vivid_ambient ? 1 : 0;
        if (fields.last_algorithm_id !== undefined) user.last_algorithm_id = fields.last_algorithm_id;
        if (fields.last_practice_target !== undefined) user.last_practice_target = fields.last_practice_target;
        if (fields.last_language !== undefined) user.last_language = fields.last_language;
        if (fields.display_name !== undefined) user.display_name = fields.display_name;
        user.updated_at = nowIso();
        flush();
        return serializeUser(user);
      },
      issueSession(userId) {
        const rawToken = crypto.randomBytes(32).toString('base64url');
        state.sessions.push({
          id: state.nextIds.sessions++,
          user_id: userId,
          token_hash: hashToken(rawToken),
          expires_at: futureIsoDays(SESSION_TTL_DAYS),
          created_at: nowIso(),
        });
        flush();
        return rawToken;
      },
      getSessionUser(rawToken) {
        const th = hashToken(rawToken);
        const sess = state.sessions.find((s) => s.token_hash === th);
        if (!sess) return null;
        if (sess.expires_at < nowIso()) {
          state.sessions = state.sessions.filter((s) => s.token_hash !== th);
          flush();
          return null;
        }
        const user = state.users.find((u) => u.id === sess.user_id);
        return user ? serializeUser(user) : null;
      },
      revokeSession(rawToken) {
        const th = hashToken(rawToken);
        state.sessions = state.sessions.filter((s) => s.token_hash !== th);
        flush();
      },
      listSnippets(userId, targetDs, language) {
        return state.saved_snippets
          .filter(
            (s) =>
              s.user_id === userId &&
              (!targetDs || s.target_ds === targetDs) &&
              (!language || s.language === language)
          )
          .sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))
          .map(serializeSnippet);
      },
      createSnippet(userId, { title, target_ds, language, code, stdin_text }) {
        const ts = nowIso();
        const row = {
          id: state.nextIds.snippets++,
          user_id: userId,
          title,
          target_ds,
          language,
          code,
          stdin_text,
          created_at: ts,
          updated_at: ts,
        };
        state.saved_snippets.push(row);
        flush();
        return serializeSnippet(row);
      },
      getSnippet(userId, snippetId) {
        const row = state.saved_snippets.find((s) => s.id === snippetId && s.user_id === userId);
        return row ? serializeSnippet(row) : null;
      },
      updateSnippet(userId, snippetId, fields) {
        const row = state.saved_snippets.find((s) => s.id === snippetId && s.user_id === userId);
        if (!row) return null;
        for (const key of ['title', 'target_ds', 'language', 'code', 'stdin_text']) {
          if (fields[key] !== undefined) row[key] = fields[key];
        }
        row.updated_at = nowIso();
        flush();
        return serializeSnippet(row);
      },
      deleteSnippet(userId, snippetId) {
        const before = state.saved_snippets.length;
        state.saved_snippets = state.saved_snippets.filter(
          (s) => !(s.id === snippetId && s.user_id === userId)
        );
        if (state.saved_snippets.length !== before) {
          flush();
          return true;
        }
        return false;
      },
      listProgress(userId) {
        return state.learning_progress
          .filter((p) => p.user_id === userId)
          .sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))
          .map(serializeProgress);
      },
      upsertProgress(userId, { algorithm_id, ds_id, status, bookmarked, last_step_index }) {
        let row = state.learning_progress.find(
          (p) => p.user_id === userId && p.algorithm_id === algorithm_id
        );
        const ts = nowIso();
        if (row) {
          if (status !== undefined) row.status = status;
          if (bookmarked !== undefined) row.bookmarked = bookmarked ? 1 : 0;
          if (last_step_index !== undefined) row.last_step_index = Math.max(0, last_step_index);
          if (ds_id) row.ds_id = ds_id;
          row.updated_at = ts;
        } else {
          row = {
            id: state.nextIds.progress++,
            user_id: userId,
            algorithm_id,
            ds_id,
            status: status || 'in_progress',
            bookmarked: bookmarked ? 1 : 0,
            last_step_index: Math.max(0, last_step_index || 0),
            updated_at: ts,
          };
          state.learning_progress.push(row);
        }
        flush();
        return serializeProgress(row);
      },
      listHistory(userId, limit) {
        const safeLimit = Math.max(1, Math.min(100, limit || 25));
        return state.execution_history
          .filter((h) => h.user_id === userId)
          .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
          .slice(0, safeLimit)
          .map(serializeHistory);
      },
      recordHistory(userId, { language, target_ds, mode, status, execution_ms, output_preview, error_message }) {
        const row = {
          id: state.nextIds.history++,
          user_id: userId,
          language,
          target_ds,
          mode,
          status,
          execution_ms: Math.max(0, execution_ms || 0),
          output_preview: String(output_preview || '').slice(0, 600),
          error_message: String(error_message || '').slice(0, 600),
          created_at: nowIso(),
        };
        state.execution_history.push(row);
        flush();
        return serializeHistory(row);
      },
      clearHistory(userId) {
        const before = state.execution_history.length;
        state.execution_history = state.execution_history.filter((h) => h.user_id !== userId);
        flush();
        return before - state.execution_history.length;
      },
    };
  }
}

// ---------------------------------------------------------------------------
// Native Code Executor (when python3 / gcc / g++ exist on PATH)
// ---------------------------------------------------------------------------

const PYTHON_TRACE_SCRIPT = `
import sys, json, io, traceback
TRACE_MARKER = "__NADI_TRACE_JSON__"
MAX_STEPS = 250
steps = []
real_stdout = sys.stdout
captured_out = io.StringIO()
class TeeStdout:
    def write(self, s):
        captured_out.write(s)
        return len(s)
    def flush(self): pass
def safe_val(v, depth=0):
    if depth > 4: return "..."
    if v is None or isinstance(v, (bool, int, float, str)): return v
    if isinstance(v, (list, tuple, set)): return [safe_val(x, depth + 1) for x in list(v)[:64]]
    if isinstance(v, dict): return {str(k): safe_val(val, depth + 1) for idx, (k, val) in enumerate(v.items()) if idx < 40}
    if hasattr(v, "__dict__"): return {str(k): safe_val(val, depth + 1) for k, val in vars(v).items() if not str(k).startswith("__")}
    try: return repr(v)
    except Exception: return "<object>"
def format_disp(v):
    if isinstance(v, str): return f'"{v}"'
    if isinstance(v, (list, dict)):
        try: return json.dumps(v)
        except Exception: return str(v)
    return str(v)
def get_call_stack(frame):
    stack = []
    cur = frame
    while cur is not None:
        if cur.f_code.co_filename == "main.py": stack.append(cur.f_code.co_name + "()")
        cur = cur.f_back
    stack.reverse()
    return stack or ["<module>"]
def tracer(frame, event, arg):
    if frame.f_code.co_filename != "main.py": return None
    if event not in ("line", "call", "return"): return tracer
    if len(steps) >= MAX_STEPS: return None
    raw_scope = {}
    vars_display = {}
    for src in (frame.f_locals, frame.f_globals):
        for k, v in src.items():
            if k in raw_scope or k.startswith("__") or callable(v): continue
            if type(v).__name__ in ("module", "function", "type", "builtin_function_or_method"): continue
            sv = safe_val(v)
            raw_scope[k] = sv
            vars_display[k] = format_disp(sv)
    fn_name = frame.f_code.co_name
    exp = f"Executing line {frame.f_lineno}"
    if event == "call": exp = f"Entering {fn_name}()"
    elif event == "return": exp = f"Returning from {fn_name}(): {safe_val(arg)}"
    steps.append({"line": frame.f_lineno, "explanation": exp, "variables": vars_display, "rawScope": raw_scope, "callStack": get_call_stack(frame), "outputSoFar": captured_out.getvalue()})
    return tracer
with open("main.py", "r", encoding="utf-8") as f:
    source = f.read()
error_msg = None
sys.stdout = TeeStdout()
try:
    code_obj = compile(source, "main.py", "exec")
    ns = {"__name__": "__main__", "__builtins__": __builtins__}
    sys.settrace(tracer)
    exec(code_obj, ns, ns)
except SyntaxError as e:
    error_msg = f"SyntaxError on line {e.lineno}: {e.msg}"
except Exception as e:
    tb = traceback.extract_tb(e.__traceback__)
    line_num = None
    for frame in tb:
        if frame.filename == "main.py": line_num = frame.lineno
    error_msg = f"Line {line_num}: {type(e).__name__}: {e}" if line_num else f"{type(e).__name__}: {e}"
finally:
    sys.settrace(None)
    sys.stdout = real_stdout
real_stdout.write(TRACE_MARKER + json.dumps({"steps": steps, "output": captured_out.getvalue(), "error": error_msg}))
`;

function runSubprocess(cmd, args, { cwd, stdin = '', timeoutMs = RUN_TIMEOUT_MS }) {
  return new Promise((resolve) => {
    const cleanEnv = {
      PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
      LANG: 'C.UTF-8',
      LC_ALL: 'C.UTF-8',
    };
    const child = spawn(cmd, args, {
      cwd,
      env: cleanEnv,
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let killedByTimeout = false;
    let totalBytes = 0;

    const timer = setTimeout(() => {
      killedByTimeout = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      if (totalBytes < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString('utf8');
        totalBytes += chunk.length;
      }
    });
    child.stderr.on('data', (chunk) => {
      if (totalBytes < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString('utf8');
        totalBytes += chunk.length;
      }
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr, timedOut: false, errorCode: err.code, errorMessage: err.message });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut: killedByTimeout });
    });
    if (stdin) {
      child.stdin.write(stdin);
    }
    child.stdin.end();
  });
}

async function executeCode({ language, code, stdin, mode }) {
  if (!code || !code.trim()) {
    return { status: 'error', stage: 'validation', output: '', error: 'Code cannot be empty.' };
  }
  if (code.length > MAX_CODE_CHARS || stdin.length > MAX_STDIN_CHARS) {
    return { status: 'error', stage: 'validation', output: '', error: 'Code or input exceeds size limit.' };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nadi-exec-'));
  try {
    if (language === 'python') {
      const mainPath = path.join(tmpDir, 'main.py');
      fs.writeFileSync(mainPath, code, 'utf8');
      if (mode === 'trace') {
        const tracerPath = path.join(tmpDir, '__tracer.py');
        fs.writeFileSync(tracerPath, PYTHON_TRACE_SCRIPT, 'utf8');
        const res = await runSubprocess('python3', ['-I', tracerPath], { cwd: tmpDir, stdin });
        if (res.errorCode === 'ENOENT') {
          return {
            status: 'error',
            stage: 'runtime',
            runtimeMissing: true,
            output: '',
            error: 'Python runtime is not installed in this Cloud Run image.',
          };
        }
        if (res.timedOut) {
          return { status: 'error', stage: 'runtime', output: '', error: 'Execution timed out.' };
        }
        const marker = '__NADI_TRACE_JSON__';
        const idx = res.stdout.indexOf(marker);
        if (idx === -1) {
          return {
            status: 'error',
            stage: 'runtime',
            output: res.stdout,
            error: res.stderr.trim() || 'Python trace failed.',
          };
        }
        const payload = JSON.parse(res.stdout.slice(idx + marker.length));
        if (payload.error) {
          return { status: 'error', stage: 'runtime', output: payload.output || '', error: payload.error };
        }
        return { status: 'completed', output: payload.output || '', steps: payload.steps || [] };
      }

      const res = await runSubprocess('python3', ['-I', 'main.py'], { cwd: tmpDir, stdin });
      if (res.errorCode === 'ENOENT') {
        return {
          status: 'error',
          stage: 'runtime',
          runtimeMissing: true,
          output: '',
          error: 'Python runtime is not installed in this Cloud Run image.',
        };
      }
      if (res.timedOut) {
        return { status: 'error', stage: 'runtime', output: res.stdout, error: 'Execution timed out.' };
      }
      if (res.code !== 0) {
        return {
          status: 'error',
          stage: 'runtime',
          output: res.stdout,
          error: res.stderr.trim() || `Exited with status ${res.code}`,
        };
      }
      return { status: 'completed', output: res.stdout };
    }

    if (language === 'cpp' || language === 'c') {
      const srcName = language === 'cpp' ? 'main.cpp' : 'main.c';
      const compiler = language === 'cpp' ? 'g++' : 'gcc';
      const args =
        language === 'cpp'
          ? ['-std=c++17', '-O2', srcName, '-o', 'main_bin']
          : ['-std=c11', '-O2', srcName, '-o', 'main_bin', '-lm'];
      fs.writeFileSync(path.join(tmpDir, srcName), code, 'utf8');

      const compileRes = await runSubprocess(compiler, args, {
        cwd: tmpDir,
        timeoutMs: COMPILE_TIMEOUT_MS,
      });
      if (compileRes.errorCode === 'ENOENT') {
        return {
          status: 'error',
          stage: 'compile',
          runtimeMissing: true,
          output: '',
          error: `${language.toUpperCase()} compiler (${compiler}) is not installed in this Node.js Cloud Run image. Use Java or Python, or deploy with the Dockerfile for native ${language.toUpperCase()} support.`,
        };
      }
      if (compileRes.timedOut) {
        return { status: 'error', stage: 'compile', output: '', error: 'Compilation timed out.' };
      }
      if (compileRes.code !== 0) {
        return {
          status: 'error',
          stage: 'compile',
          output: '',
          error: compileRes.stderr.trim() || 'Compilation failed.',
        };
      }

      const runRes = await runSubprocess('./main_bin', [], { cwd: tmpDir, stdin });
      if (runRes.timedOut) {
        return { status: 'error', stage: 'runtime', output: runRes.stdout, error: 'Execution timed out.' };
      }
      if (runRes.code !== 0) {
        return {
          status: 'error',
          stage: 'runtime',
          output: runRes.stdout,
          error: runRes.stderr.trim() || `Exited with status ${runRes.code}`,
        };
      }
      return { status: 'completed', output: runRes.stdout };
    }

    return {
      status: 'error',
      stage: 'validation',
      output: '',
      error: `Unsupported backend language: ${language}`,
    };
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // Ignore temp cleanup error
    }
  }
}

// ---------------------------------------------------------------------------
// HTTP Helpers & Router
// ---------------------------------------------------------------------------

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request entity too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', (err) => reject(err));
  });
}

function extractBearerToken(req) {
  const auth = String(req.headers.authorization || '').trim();
  if (!auth.toLowerCase().startsWith('bearer ')) return null;
  const token = auth.slice(7).trim();
  return token || null;
}

function serveStaticFrontend(req, res, pathname) {
  const indexFile = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexFile)) {
    res.writeHead(503, {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    res.end('NADI frontend build not found. Run `npm run build` first.');
    return;
  }

  let fileToServe = indexFile;
  const rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (rel) {
    const candidate = path.resolve(DIST_DIR, rel);
    const distPrefix = DIST_DIR + path.sep;
    if (candidate.startsWith(distPrefix) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      fileToServe = candidate;
    }
  }

  const ext = path.extname(fileToServe).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const stat = fs.statSync(fileToServe);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(fileToServe).pipe(res);
}

async function startNodeServer() {
  const store = await createStore();

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = urlObj.pathname;
      const method = (req.method || 'GET').toUpperCase();

      if (!pathname.startsWith('/api')) {
        serveStaticFrontend(req, res, pathname);
        return;
      }

      if (pathname === '/api/health' && method === 'GET') {
        return sendJson(res, 200, { status: 'ok', backend: 'node', database: store.backendType });
      }

      const rawToken = extractBearerToken(req);
      const currentUser = rawToken ? store.getSessionUser(rawToken) : null;

      const requireAuth = () => {
        if (!currentUser) {
          sendJson(res, 401, { status: 'error', error: 'Authentication required. Please sign in.' });
          return false;
        }
        return true;
      };

      if (pathname === '/api/execute' && method === 'POST') {
        const body = await readJsonBody(req);
        const language = String(body.language || '').trim().toLowerCase();
        const code = typeof body.code === 'string' ? body.code : '';
        const stdin = typeof body.stdin === 'string' ? body.stdin : '';
        const mode = String(body.mode || 'run').trim().toLowerCase();
        const targetDs = String(body.target_ds || 'normal').trim().slice(0, 64) || 'normal';

        if (!language) {
          return sendJson(res, 400, {
            status: 'error',
            stage: 'validation',
            output: '',
            error: 'Missing language parameter.',
          });
        }

        const startedAt = Date.now();
        const result = await executeCode({ language, code, stdin, mode });
        const elapsedMs = Math.max(0, Date.now() - startedAt);

        if (currentUser && !result.runtimeMissing) {
          try {
            store.recordHistory(currentUser.id, {
              language,
              target_ds: targetDs,
              mode: mode === 'trace' ? 'dry-run' : 'run',
              status: result.status === 'completed' ? 'completed' : 'error',
              execution_ms: elapsedMs,
              output_preview: result.output || '',
              error_message: result.error || '',
            });
          } catch {
            // Non-fatal history failure
          }
        }
        return sendJson(res, 200, result);
      }

      if (pathname === '/api/auth/register' && method === 'POST') {
        const body = await readJsonBody(req);
        const email = normalizeEmail(body.email);
        const password = String(body.password || '');
        const rawName = String(body.display_name || '').trim();

        if (!isValidEmail(email)) {
          return sendJson(res, 400, { status: 'error', error: 'Please enter a valid email address.' });
        }
        if (password.length < 6 || password.length > 128) {
          return sendJson(res, 400, {
            status: 'error',
            error: 'Password must be between 6 and 128 characters.',
          });
        }
        if (store.getUserByEmail(email)) {
          return sendJson(res, 409, {
            status: 'error',
            error: 'An account with this email already exists. Please sign in.',
          });
        }
        const displayName = (rawName || email.split('@')[0]).slice(0, 60);
        const user = store.createUser(email, displayName, hashPassword(password));
        const token = store.issueSession(user.id);
        return sendJson(res, 201, { status: 'ok', user, token });
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        const body = await readJsonBody(req);
        const email = normalizeEmail(body.email);
        const password = String(body.password || '');
        if (!isValidEmail(email) || !password) {
          return sendJson(res, 400, { status: 'error', error: 'Valid email and password are required.' });
        }
        const userRow = store.getUserByEmail(email);
        if (!userRow || !verifyPassword(password, userRow.password_hash)) {
          return sendJson(res, 401, { status: 'error', error: 'Invalid email or password.' });
        }
        const user = serializeUser(userRow);
        const token = store.issueSession(user.id);
        return sendJson(res, 200, { status: 'ok', user, token });
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        if (rawToken) store.revokeSession(rawToken);
        return sendJson(res, 200, { status: 'ok' });
      }

      if (pathname === '/api/auth/me' && method === 'GET') {
        if (!requireAuth()) return;
        return sendJson(res, 200, { status: 'ok', user: currentUser });
      }

      if (pathname === '/api/preferences' && method === 'PATCH') {
        if (!requireAuth()) return;
        const body = await readJsonBody(req);
        const fields = {};
        if (body.vivid_ambient !== undefined) {
          if (typeof body.vivid_ambient !== 'boolean') {
            return sendJson(res, 400, { status: 'error', error: 'Invalid vivid_ambient flag.' });
          }
          fields.vivid_ambient = body.vivid_ambient;
        }
        if (typeof body.last_algorithm_id === 'string') {
          fields.last_algorithm_id = body.last_algorithm_id.slice(0, 80);
        }
        if (typeof body.last_practice_target === 'string') {
          fields.last_practice_target = body.last_practice_target.slice(0, 60);
        }
        if (body.last_language !== undefined) {
          if (!VALID_LANGUAGES.has(body.last_language)) {
            return sendJson(res, 400, { status: 'error', error: 'Invalid language preference.' });
          }
          fields.last_language = body.last_language;
        }
        if (body.display_name !== undefined) {
          if (typeof body.display_name !== 'string' || !body.display_name.trim()) {
            return sendJson(res, 400, { status: 'error', error: 'Display name cannot be empty.' });
          }
          fields.display_name = body.display_name.trim().slice(0, 60);
        }
        const updated = store.updateUserPreferences(currentUser.id, fields);
        return sendJson(res, 200, { status: 'ok', user: updated });
      }

      if (pathname === '/api/snippets' && method === 'GET') {
        if (!requireAuth()) return;
        const targetDs = urlObj.searchParams.get('target_ds')?.trim() || null;
        const language = urlObj.searchParams.get('language')?.trim() || null;
        return sendJson(res, 200, {
          status: 'ok',
          snippets: store.listSnippets(currentUser.id, targetDs, language),
        });
      }

      if (pathname === '/api/snippets' && method === 'POST') {
        if (!requireAuth()) return;
        const body = await readJsonBody(req);
        const title = String(body.title || '').trim();
        const targetDs = String(body.target_ds || 'normal').trim().slice(0, 64) || 'normal';
        const language = String(body.language || '').trim().toLowerCase();
        const code = body.code;
        const stdinText = typeof body.stdin_text === 'string' ? body.stdin_text : '';

        if (!title || title.length > 100) {
          return sendJson(res, 400, { status: 'error', error: 'Snippet title must be 1–100 characters.' });
        }
        if (!VALID_LANGUAGES.has(language)) {
          return sendJson(res, 400, { status: 'error', error: 'Unsupported snippet language.' });
        }
        if (typeof code !== 'string' || !code.trim()) {
          return sendJson(res, 400, { status: 'error', error: 'Snippet code cannot be empty.' });
        }
        if (code.length > MAX_CODE_CHARS || stdinText.length > MAX_STDIN_CHARS) {
          return sendJson(res, 400, { status: 'error', error: 'Snippet exceeds size limits.' });
        }

        const snippet = store.createSnippet(currentUser.id, {
          title,
          target_ds: targetDs,
          language,
          code,
          stdin_text: stdinText,
        });
        return sendJson(res, 201, { status: 'ok', snippet });
      }

      const snippetMatch = pathname.match(/^\/api\/snippets\/(\d+)$/);
      if (snippetMatch) {
        if (!requireAuth()) return;
        const snippetId = Number.parseInt(snippetMatch[1], 10);
        if (method === 'GET') {
          const snippet = store.getSnippet(currentUser.id, snippetId);
          if (!snippet) return sendJson(res, 404, { status: 'error', error: 'Snippet not found.' });
          return sendJson(res, 200, { status: 'ok', snippet });
        }
        if (method === 'PUT') {
          const body = await readJsonBody(req);
          const fields = {};
          if (body.title !== undefined) {
            const title = String(body.title).trim();
            if (!title || title.length > 100) {
              return sendJson(res, 400, { status: 'error', error: 'Snippet title must be 1–100 characters.' });
            }
            fields.title = title;
          }
          if (body.language !== undefined) {
            const lang = String(body.language).trim().toLowerCase();
            if (!VALID_LANGUAGES.has(lang)) {
              return sendJson(res, 400, { status: 'error', error: 'Unsupported snippet language.' });
            }
            fields.language = lang;
          }
          if (body.code !== undefined) {
            if (typeof body.code !== 'string' || !body.code.trim() || body.code.length > MAX_CODE_CHARS) {
              return sendJson(res, 400, { status: 'error', error: 'Invalid snippet code.' });
            }
            fields.code = body.code;
          }
          if (body.stdin_text !== undefined) {
            if (typeof body.stdin_text !== 'string' || body.stdin_text.length > MAX_STDIN_CHARS) {
              return sendJson(res, 400, { status: 'error', error: 'Invalid stdin text.' });
            }
            fields.stdin_text = body.stdin_text;
          }
          if (typeof body.target_ds === 'string') {
            fields.target_ds = body.target_ds.trim().slice(0, 64);
          }
          const updated = store.updateSnippet(currentUser.id, snippetId, fields);
          if (!updated) return sendJson(res, 404, { status: 'error', error: 'Snippet not found.' });
          return sendJson(res, 200, { status: 'ok', snippet: updated });
        }
        if (method === 'DELETE') {
          const deleted = store.deleteSnippet(currentUser.id, snippetId);
          if (!deleted) return sendJson(res, 404, { status: 'error', error: 'Snippet not found.' });
          return sendJson(res, 200, { status: 'ok' });
        }
      }

      if (pathname === '/api/progress' && method === 'GET') {
        if (!requireAuth()) return;
        return sendJson(res, 200, { status: 'ok', progress: store.listProgress(currentUser.id) });
      }

      const progressMatch = pathname.match(/^\/api\/progress\/([^/]+)$/);
      if (progressMatch && method === 'PUT') {
        if (!requireAuth()) return;
        const cleanAlgoId = decodeURIComponent(progressMatch[1]).trim().slice(0, 80);
        if (!cleanAlgoId) {
          return sendJson(res, 400, { status: 'error', error: 'Invalid algorithm_id.' });
        }
        const body = await readJsonBody(req);
        const dsId = String(body.ds_id || 'arrays').trim().slice(0, 64);
        const status = body.status;
        const bookmarked = body.bookmarked;
        let lastStepIndex = body.last_step_index;

        if (status !== undefined && !VALID_PROGRESS_STATUSES.has(status)) {
          return sendJson(res, 400, { status: 'error', error: 'Invalid status value.' });
        }
        if (bookmarked !== undefined && typeof bookmarked !== 'boolean') {
          return sendJson(res, 400, { status: 'error', error: 'Invalid bookmarked flag.' });
        }
        if (lastStepIndex !== undefined) {
          const parsed = Number.parseInt(String(lastStepIndex), 10);
          if (Number.isNaN(parsed)) {
            return sendJson(res, 400, { status: 'error', error: 'Invalid step index.' });
          }
          lastStepIndex = Math.max(0, parsed);
        }
        const item = store.upsertProgress(currentUser.id, {
          algorithm_id: cleanAlgoId,
          ds_id: dsId,
          status,
          bookmarked,
          last_step_index: lastStepIndex,
        });
        return sendJson(res, 200, { status: 'ok', progress: item });
      }

      if (pathname === '/api/history') {
        if (!requireAuth()) return;
        if (method === 'GET') {
          const rawLimit = Number.parseInt(urlObj.searchParams.get('limit') || '25', 10);
          return sendJson(res, 200, {
            status: 'ok',
            history: store.listHistory(currentUser.id, Number.isNaN(rawLimit) ? 25 : rawLimit),
          });
        }
        if (method === 'POST') {
          const body = await readJsonBody(req);
          const language = String(body.language || 'java').trim().toLowerCase();
          if (!VALID_LANGUAGES.has(language)) {
            return sendJson(res, 400, { status: 'error', error: 'Unsupported language.' });
          }
          const targetDs = String(body.target_ds || 'general').trim().slice(0, 64);
          const mode = body.mode === 'dry-run' || body.mode === 'trace' ? 'dry-run' : 'run';
          const status = body.status === 'completed' ? 'completed' : 'error';
          const parsedMs = Number.parseInt(String(body.execution_ms || 0), 10);
          const entry = store.recordHistory(currentUser.id, {
            language,
            target_ds: targetDs,
            mode,
            status,
            execution_ms: Number.isNaN(parsedMs) ? 0 : Math.max(0, parsedMs),
            output_preview: String(body.output_preview || ''),
            error_message: String(body.error_message || ''),
          });
          return sendJson(res, 201, { status: 'ok', entry });
        }
        if (method === 'DELETE') {
          return sendJson(res, 200, { status: 'ok', deleted: store.clearHistory(currentUser.id) });
        }
      }

      return sendJson(res, 404, { status: 'error', error: 'API endpoint not found.' });
    } catch (err) {
      if (err && err.statusCode === 413) {
        return sendJson(res, 413, { status: 'error', error: 'Request payload too large.' });
      }
      return sendJson(res, 500, { status: 'error', error: 'Internal server error.' });
    }
  });

  server.listen(PORT, HOST, () => {
    console.log(`NADI Node server listening on http://${HOST}:${PORT} (storage=${store.backendType})`);
  });
}

// ---------------------------------------------------------------------------
// Entrypoint: Prefer Python Flask + Gunicorn when installed, otherwise Node
// ---------------------------------------------------------------------------

const pythonTarget = shouldDelegateToPython();
if (pythonTarget) {
  const child = spawn(pythonTarget.cmd, pythonTarget.args, {
    cwd: __dirname,
    env: { ...process.env, HOST, PORT: String(PORT) },
    stdio: 'inherit',
  });
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => child.kill(sig));
  }
  child.on('exit', (code, signal) => {
    if (signal) process.kill(process.pid, signal);
    process.exit(code ?? 0);
  });
  child.on('error', () => {
    startNodeServer();
  });
} else {
  startNodeServer();
}
