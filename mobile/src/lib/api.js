// الاتصال بخادم «عزيمة»
import Constants from 'expo-constants';
import { store } from './storage';
import { mockApi } from './mock';

let base = null;
let session = null;
const listeners = new Set();

export const DEFAULT_API = Constants.expoConfig?.extra?.apiUrl || 'demo';
export const isDemo = () => apiBase() === 'demo';

export async function loadSession() {
  base = (await store.get('az.api')) || DEFAULT_API;
  const raw = await store.get('az.session');
  session = raw ? JSON.parse(raw) : null;
  return session;
}
export const getSession = () => session;
export const apiBase = () => base || DEFAULT_API;
export async function setApiBase(url) { base = url.trim().replace(/\/+$/, '') || 'demo'; await store.set('az.api', base); }
export async function setSession(s) {
  session = s;
  if (s) await store.set('az.session', JSON.stringify(s)); else await store.del('az.session');
  listeners.forEach((f) => f(s));
}
export const onSession = (f) => { listeners.add(f); return () => listeners.delete(f); };

export async function api(path, { method = 'GET', body } = {}) {
  if (isDemo()) return mockApi(path, method, body || {});
  let res;
  try {
    res = await fetch(apiBase() + '/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('ما گدرنا نتصل بالخادم — تأكد من الإنترنت أو عنوان الخادم بالإعدادات');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && session) await setSession(null);
  if (!res.ok) throw Object.assign(new Error(data.error || 'حدث خطأ'), { status: res.status });
  return data;
}

export const inviteUrl = (slug) => (isDemo() ? `(رابط تجريبي) azima/inv/${slug}` : `${apiBase()}/inv/${slug}`);

// تحويل ملف محلي (صورة/صوت) إلى data URL للرفع
export async function fileToDataUrl(uri, mime) {
  const blob = await (await fetch(uri)).blob();
  const typed = mime && blob.type !== mime ? new Blob([blob], { type: mime }) : blob;
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(typed); });
}
