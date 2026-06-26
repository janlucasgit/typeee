// Thin wrapper around fetch for the typeee API.
async function request(url, opts = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  me: () => request('/api/auth/me'),
  register: (body) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  verify: (code) => request('/api/auth/verify', { method: 'POST', body: JSON.stringify({ code }) }),
  resendVerification: () => request('/api/auth/resend-verification', { method: 'POST' }),
  submitTest: (body) => request('/api/tests', { method: 'POST', body: JSON.stringify(body) }),
  history: () => request('/api/tests/history'),
  analysis: () => request('/api/tests/analysis'),
};
