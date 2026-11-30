const KEY = 'wasl.session';
export const session = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} },
  clear() { try { localStorage.removeItem(KEY); } catch {} },
};
export async function api(path, { method = 'GET', body } = {}) {
  const s = session.get();
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(s?.token ? { Authorization: `Bearer ${s.token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && s) { session.clear(); }
  if (!res.ok) throw Object.assign(new Error(data.error || 'حدث خطأ'), { status: res.status });
  return data;
}
export function homeFor(role) {
  return { admin: '/admin', provider: '/app', collector: '/app/collect', subscriber: '/me', doctor: '/clinic', secretary: '/clinic', host: '/azima/app', az_admin: '/azima/admin' }[role] || '/';
}
