let authToken = null;
let currentUser = null;
const authListeners = new Set();

function notifyAuthChange() {
  const snapshot = getAuthState();
  authListeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function getAuthState() {
  return {
    token: authToken,
    user: currentUser,
    isAuthenticated: Boolean(authToken && currentUser)
  };
}

export function getAuthToken() {
  return authToken;
}

export function subscribeAuth(listener) {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
}

export function setAuthSession(user, token) {
  currentUser = user || null;
  authToken = token || null;
  notifyAuthChange();
}

export function clearAuthSession() {
  currentUser = null;
  authToken = null;
  notifyAuthChange();
}

async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers
    });
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : 'Network request failed.'
    };
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (response.status === 401 && authToken) {
    clearAuthSession();
  }

  if (!response.ok || (data && data.status === 'error')) {
    return {
      ok: false,
      status: response.status,
      data,
      error: (data && data.error) || `Request failed (${response.status}).`
    };
  }

  return {
    ok: true,
    status: response.status,
    data,
    error: null
  };
}

export async function registerUser({ email, password, displayName }) {
  const res = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      display_name: displayName || ''
    })
  });
  if (res.ok && res.data?.user && res.data?.token) {
    setAuthSession(res.data.user, res.data.token);
  }
  return res;
}

export async function loginUser({ email, password }) {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (res.ok && res.data?.user && res.data?.token) {
    setAuthSession(res.data.user, res.data.token);
  }
  return res;
}

export async function logoutUser() {
  if (authToken) {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  }
  clearAuthSession();
}

export async function updatePreferences(prefs) {
  if (!authToken) return { ok: false, status: 401, data: null, error: 'Not signed in.' };
  const res = await apiRequest('/api/preferences', {
    method: 'PATCH',
    body: JSON.stringify(prefs)
  });
  if (res.ok && res.data?.user) {
    currentUser = res.data.user;
    notifyAuthChange();
  }
  return res;
}

export async function fetchSnippets(targetDs) {
  const qs = targetDs ? `?target_ds=${encodeURIComponent(targetDs)}` : '';
  return apiRequest(`/api/snippets${qs}`);
}

export async function createSnippet({ title, targetDs, language, code, stdinText }) {
  return apiRequest('/api/snippets', {
    method: 'POST',
    body: JSON.stringify({
      title,
      target_ds: targetDs || 'normal',
      language,
      code,
      stdin_text: stdinText || ''
    })
  });
}

export async function updateSnippet(snippetId, payload) {
  return apiRequest(`/api/snippets/${encodeURIComponent(snippetId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export async function deleteSnippet(snippetId) {
  return apiRequest(`/api/snippets/${encodeURIComponent(snippetId)}`, {
    method: 'DELETE'
  });
}

export async function fetchProgress() {
  return apiRequest('/api/progress');
}

export async function saveProgress(algorithmId, { dsId, status, bookmarked, lastStepIndex }) {
  if (!authToken) return { ok: false, status: 401, data: null, error: 'Not signed in.' };
  return apiRequest(`/api/progress/${encodeURIComponent(algorithmId)}`, {
    method: 'PUT',
    body: JSON.stringify({
      ds_id: dsId,
      status,
      bookmarked,
      last_step_index: lastStepIndex
    })
  });
}

export async function fetchExecutionHistory(limit = 20) {
  return apiRequest(`/api/history?limit=${encodeURIComponent(limit)}`);
}

export async function recordClientExecution({
  language,
  targetDs,
  mode,
  status,
  executionMs,
  outputPreview,
  errorMessage
}) {
  if (!authToken) return { ok: false, status: 401, data: null, error: 'Not signed in.' };
  return apiRequest('/api/history', {
    method: 'POST',
    body: JSON.stringify({
      language,
      target_ds: targetDs || 'general',
      mode: mode || 'run',
      status: status || 'completed',
      execution_ms: executionMs || 0,
      output_preview: outputPreview || '',
      error_message: errorMessage || ''
    })
  });
}

export async function clearExecutionHistory() {
  return apiRequest('/api/history', { method: 'DELETE' });
}
