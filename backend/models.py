from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from .db import db_session


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def serialize_user(row: Any) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "email": row["email"],
        "display_name": row["display_name"],
        "vivid_ambient": bool(row["vivid_ambient"]),
        "last_algorithm_id": row["last_algorithm_id"],
        "last_practice_target": row["last_practice_target"],
        "last_language": row["last_language"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def serialize_snippet(row: Any) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "title": row["title"],
        "target_ds": row["target_ds"],
        "language": row["language"],
        "code": row["code"],
        "stdin_text": row["stdin_text"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def serialize_progress(row: Any) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "algorithm_id": row["algorithm_id"],
        "ds_id": row["ds_id"],
        "status": row["status"],
        "bookmarked": bool(row["bookmarked"]),
        "last_step_index": row["last_step_index"],
        "updated_at": row["updated_at"],
    }


def serialize_history(row: Any) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "language": row["language"],
        "target_ds": row["target_ds"],
        "mode": row["mode"],
        "status": row["status"],
        "execution_ms": row["execution_ms"],
        "output_preview": row["output_preview"],
        "error_message": row["error_message"],
        "created_at": row["created_at"],
    }


# ---------------------------------------------------------------------------
# Users & Preferences
# ---------------------------------------------------------------------------

def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,),
        ).fetchone()
        return dict(row) if row is not None else None


def get_user_by_id(user_id: int) -> Optional[Dict[str, Any]]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return dict(row) if row is not None else None


def create_user(email: str, display_name: str, password_hash: str) -> Dict[str, Any]:
    now = utc_now_iso()
    with db_session() as conn:
        cur = conn.execute(
            """
            INSERT INTO users (
                email, display_name, password_hash,
                vivid_ambient, last_algorithm_id, last_practice_target, last_language,
                created_at, updated_at
            )
            VALUES (?, ?, ?, 0, 'array-bubble-sort', '', 'java', ?, ?)
            """,
            (email, display_name, password_hash, now, now),
        )
        row = conn.execute(
            "SELECT * FROM users WHERE id = ?",
            (cur.lastrowid,),
        ).fetchone()
        return serialize_user(row)


def update_user_preferences(
    user_id: int,
    *,
    vivid_ambient: Optional[bool] = None,
    last_algorithm_id: Optional[str] = None,
    last_practice_target: Optional[str] = None,
    last_language: Optional[str] = None,
    display_name: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    with db_session() as conn:
        existing = conn.execute(
            "SELECT * FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        if existing is None:
            return None

        next_vivid = (
            (1 if vivid_ambient else 0)
            if vivid_ambient is not None
            else existing["vivid_ambient"]
        )
        next_algo = (
            last_algorithm_id
            if last_algorithm_id is not None
            else existing["last_algorithm_id"]
        )
        next_target = (
            last_practice_target
            if last_practice_target is not None
            else existing["last_practice_target"]
        )
        next_lang = (
            last_language
            if last_language is not None
            else existing["last_language"]
        )
        next_name = (
            display_name
            if display_name is not None
            else existing["display_name"]
        )
        now = utc_now_iso()

        conn.execute(
            """
            UPDATE users
            SET vivid_ambient = ?,
                last_algorithm_id = ?,
                last_practice_target = ?,
                last_language = ?,
                display_name = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (next_vivid, next_algo, next_target, next_lang, next_name, now, user_id),
        )
        updated = conn.execute(
            "SELECT * FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return serialize_user(updated) if updated is not None else None


# ---------------------------------------------------------------------------
# Sessions
# ---------------------------------------------------------------------------

def create_session(token_hash: str, user_id: int, expires_at: str) -> None:
    now = utc_now_iso()
    with db_session() as conn:
        conn.execute(
            "DELETE FROM sessions WHERE expires_at <= ?",
            (now,),
        )
        conn.execute(
            """
            INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (token_hash, user_id, expires_at, now),
        )


def get_user_by_session_token_hash(token_hash: str) -> Optional[Dict[str, Any]]:
    now = utc_now_iso()
    with db_session() as conn:
        row = conn.execute(
            """
            SELECT u.*
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ? AND s.expires_at > ?
            """,
            (token_hash, now),
        ).fetchone()
        return serialize_user(row) if row is not None else None


def delete_session(token_hash: str) -> None:
    with db_session() as conn:
        conn.execute(
            "DELETE FROM sessions WHERE token_hash = ?",
            (token_hash,),
        )


# ---------------------------------------------------------------------------
# Saved Snippets CRUD
# ---------------------------------------------------------------------------

def list_snippets_for_user(
    user_id: int,
    *,
    target_ds: Optional[str] = None,
    language: Optional[str] = None,
) -> List[Dict[str, Any]]:
    with db_session() as conn:
        if target_ds and language:
            rows = conn.execute(
                """
                SELECT * FROM saved_snippets
                WHERE user_id = ? AND target_ds = ? AND language = ?
                ORDER BY updated_at DESC, id DESC
                LIMIT 100
                """,
                (user_id, target_ds, language),
            ).fetchall()
        elif target_ds:
            rows = conn.execute(
                """
                SELECT * FROM saved_snippets
                WHERE user_id = ? AND target_ds = ?
                ORDER BY updated_at DESC, id DESC
                LIMIT 100
                """,
                (user_id, target_ds),
            ).fetchall()
        elif language:
            rows = conn.execute(
                """
                SELECT * FROM saved_snippets
                WHERE user_id = ? AND language = ?
                ORDER BY updated_at DESC, id DESC
                LIMIT 100
                """,
                (user_id, language),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT * FROM saved_snippets
                WHERE user_id = ?
                ORDER BY updated_at DESC, id DESC
                LIMIT 100
                """,
                (user_id,),
            ).fetchall()
        return [serialize_snippet(r) for r in rows]


def get_snippet_for_user(user_id: int, snippet_id: int) -> Optional[Dict[str, Any]]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM saved_snippets WHERE id = ? AND user_id = ?",
            (snippet_id, user_id),
        ).fetchone()
        return serialize_snippet(row) if row is not None else None


def create_snippet(
    user_id: int,
    *,
    title: str,
    target_ds: str,
    language: str,
    code: str,
    stdin_text: str = "",
) -> Dict[str, Any]:
    now = utc_now_iso()
    with db_session() as conn:
        cur = conn.execute(
            """
            INSERT INTO saved_snippets (
                user_id, title, target_ds, language, code, stdin_text, created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, title, target_ds, language, code, stdin_text, now, now),
        )
        row = conn.execute(
            "SELECT * FROM saved_snippets WHERE id = ? AND user_id = ?",
            (cur.lastrowid, user_id),
        ).fetchone()
        return serialize_snippet(row)


def update_snippet(
    user_id: int,
    snippet_id: int,
    *,
    title: Optional[str] = None,
    target_ds: Optional[str] = None,
    language: Optional[str] = None,
    code: Optional[str] = None,
    stdin_text: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    with db_session() as conn:
        existing = conn.execute(
            "SELECT * FROM saved_snippets WHERE id = ? AND user_id = ?",
            (snippet_id, user_id),
        ).fetchone()
        if existing is None:
            return None

        now = utc_now_iso()
        conn.execute(
            """
            UPDATE saved_snippets
            SET title = ?,
                target_ds = ?,
                language = ?,
                code = ?,
                stdin_text = ?,
                updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                title if title is not None else existing["title"],
                target_ds if target_ds is not None else existing["target_ds"],
                language if language is not None else existing["language"],
                code if code is not None else existing["code"],
                stdin_text if stdin_text is not None else existing["stdin_text"],
                now,
                snippet_id,
                user_id,
            ),
        )
        updated = conn.execute(
            "SELECT * FROM saved_snippets WHERE id = ? AND user_id = ?",
            (snippet_id, user_id),
        ).fetchone()
        return serialize_snippet(updated) if updated is not None else None


def delete_snippet(user_id: int, snippet_id: int) -> bool:
    with db_session() as conn:
        cur = conn.execute(
            "DELETE FROM saved_snippets WHERE id = ? AND user_id = ?",
            (snippet_id, user_id),
        )
        return cur.rowcount > 0


# ---------------------------------------------------------------------------
# Learning Progress CRUD
# ---------------------------------------------------------------------------

def list_progress_for_user(user_id: int) -> List[Dict[str, Any]]:
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT * FROM learning_progress
            WHERE user_id = ?
            ORDER BY updated_at DESC
            """,
            (user_id,),
        ).fetchall()
        return [serialize_progress(r) for r in rows]


def upsert_learning_progress(
    user_id: int,
    *,
    algorithm_id: str,
    ds_id: str,
    status: Optional[str] = None,
    bookmarked: Optional[bool] = None,
    last_step_index: Optional[int] = None,
) -> Dict[str, Any]:
    now = utc_now_iso()
    with db_session() as conn:
        existing = conn.execute(
            "SELECT * FROM learning_progress WHERE user_id = ? AND algorithm_id = ?",
            (user_id, algorithm_id),
        ).fetchone()

        if existing is None:
            next_status = status or "viewed"
            next_bookmarked = 1 if bookmarked else 0
            next_step = int(last_step_index or 0)
            conn.execute(
                """
                INSERT INTO learning_progress (
                    user_id, algorithm_id, ds_id, status, bookmarked, last_step_index, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (user_id, algorithm_id, ds_id, next_status, next_bookmarked, next_step, now),
            )
        else:
            next_status = status if status is not None else existing["status"]
            next_bookmarked = (
                (1 if bookmarked else 0) if bookmarked is not None else existing["bookmarked"]
            )
            next_step = (
                int(last_step_index)
                if last_step_index is not None
                else existing["last_step_index"]
            )
            conn.execute(
                """
                UPDATE learning_progress
                SET ds_id = ?,
                    status = ?,
                    bookmarked = ?,
                    last_step_index = ?,
                    updated_at = ?
                WHERE user_id = ? AND algorithm_id = ?
                """,
                (ds_id, next_status, next_bookmarked, next_step, now, user_id, algorithm_id),
            )

        row = conn.execute(
            "SELECT * FROM learning_progress WHERE user_id = ? AND algorithm_id = ?",
            (user_id, algorithm_id),
        ).fetchone()
        return serialize_progress(row)


# ---------------------------------------------------------------------------
# Execution History CRUD
# ---------------------------------------------------------------------------

def record_execution(
    user_id: int,
    *,
    language: str,
    target_ds: str,
    mode: str,
    status: str,
    execution_ms: int = 0,
    output_preview: str = "",
    error_message: str = "",
) -> Dict[str, Any]:
    now = utc_now_iso()
    clipped_out = (output_preview or "")[:400]
    clipped_err = (error_message or "")[:400]
    with db_session() as conn:
        cur = conn.execute(
            """
            INSERT INTO execution_history (
                user_id, language, target_ds, mode, status, execution_ms,
                output_preview, error_message, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                language,
                target_ds,
                mode,
                status,
                max(0, int(execution_ms)),
                clipped_out,
                clipped_err,
                now,
            ),
        )
        row = conn.execute(
            "SELECT * FROM execution_history WHERE id = ? AND user_id = ?",
            (cur.lastrowid, user_id),
        ).fetchone()
        return serialize_history(row)


def list_execution_history_for_user(user_id: int, limit: int = 25) -> List[Dict[str, Any]]:
    safe_limit = max(1, min(int(limit), 100))
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT * FROM execution_history
            WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
            LIMIT ?
            """,
            (user_id, safe_limit),
        ).fetchall()
        return [serialize_history(r) for r in rows]


def clear_execution_history_for_user(user_id: int) -> int:
    with db_session() as conn:
        cur = conn.execute(
            "DELETE FROM execution_history WHERE user_id = ?",
            (user_id,),
        )
        return cur.rowcount
