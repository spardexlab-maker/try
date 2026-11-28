// اختبار طابور العيادة: تسجيل ← فتح ← تذاكر ← التالي ← حجز أونلاين ← بث مباشر
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os'); const fs = require('fs'); const path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'dawri-'));
const app = require('../src/index');
let srv, B;
const call = async (p, { method = 'GET', body, token } = {}) => {
  const r = await fetch(B + p, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
};
before(() => new Promise((ok) => { srv = app.listen(0, () => { B = `http://localhost:${srv.address().port}/api`; ok(); }); }));
after(() => { srv.closeAllConnections(); srv.close(); });

test('clinic queue flow', async () => {
  const reg = await call('/auth/register-clinic', { method: 'POST', body: { name: 'د. تجربة', phone: '07701239999', password: 'secret1', clinicName: 'عيادة تجربة', doctorName: 'د. تجربة', specialty: 'أطفال', governorate: 'بغداد' } });
  assert.equal(reg.status, 200); const T = reg.data.token;
  const me = (await call('/q/me', { token: T })).data;
  const slug = me.clinic.slug;
  // closed → online booking refused
  assert.equal((await call(`/q/c/${slug}/book`, { method: 'POST', body: { name: 'x', phone: '07801112222' } })).status, 400);
  await call('/q/open', { method: 'PUT', token: T, body: { is_open: true } });
  const t1 = (await call('/q/tickets', { method: 'POST', token: T, body: { name: 'أحمد', phone: '07801112233' } })).data;
  assert.equal(t1.number, 1); assert.ok(t1.wa.startsWith('https://wa.me/964'));
  const b = (await call(`/q/c/${slug}/book`, { method: 'POST', body: { name: 'سارة', phone: '07801112222' } })).data;
  const again = (await call(`/q/c/${slug}/book`, { method: 'POST', body: { name: 'سارة', phone: '07801112222' } })).data;
  assert.equal(again.token, b.token, 'same phone gets same ticket');
  // SSE stream delivers state
  const ctrl = new AbortController();
  const res = await fetch(`${B}/q/c/${slug}/stream`, { signal: ctrl.signal });
  const reader = res.body.getReader();
  const first = new TextDecoder().decode((await reader.read()).value);
  assert.match(first, /"waiting":\[1,2\]/);
  await call('/q/next', { method: 'POST', token: T });
  const second = new TextDecoder().decode((await reader.read()).value);
  assert.match(second, /"current":1/);
  ctrl.abort();
  const pub = (await call(`/q/c/${slug}`)).data;
  assert.deepEqual(pub.waiting, [2]);
  assert.equal(JSON.stringify(pub).includes('أحمد'), false, 'public state has no patient names');
  const tk = (await call(`/q/t/${b.token}`)).data;
  assert.equal(tk.number, 2);
  await call('/q/next', { method: 'POST', token: T });
  assert.equal((await call(`/q/c/${slug}`)).data.current, 2);
  // secretary role limited
  assert.equal((await call('/q/stats', { token: T })).status, 200);
});
