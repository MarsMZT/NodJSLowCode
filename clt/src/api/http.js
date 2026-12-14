const TOKEN_KEY = 'lowcode_demo_token';

export const tokenStorage = {
  get() {
    return localStorage.getItem(TOKEN_KEY) || '';
  },
  set(token) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  }
};

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = tokenStorage.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || payload.code !== 0) {
    const error = new Error(payload?.message || `请求失败（${response.status}）`);
    error.status = response.status;
    error.code = payload?.code;
    if (response.status === 401) {
      tokenStorage.clear();
      if (!location.hash.startsWith('#/login')) location.hash = '#/login';
    }
    throw error;
  }

  return payload.data;
}

export const http = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  del: (path) => request(path, { method: 'DELETE' })
};
