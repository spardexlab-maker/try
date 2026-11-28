// اختبارات تكامل سريعة للمسار الكامل: تسجيل مزود ← مشترك ← فاتورة ← دفع
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os'); const fs = require('fs'); const path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'wasl-'));
process.env.ENABLE_MOCK_PAY = 'true';
const app = require('../src/index');
let srv, B;
const call = async (p, { method = 'GET', body, token } = {}) => {
  const r = await fetch(B + p, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
};
before(() => new Promise((ok) => { srv = app.listen(0, () => { B = `http://localhost:${srv.address().port}/api`; ok(); }); }));
after(() => srv.close());

test('full flow', async () => {
  const reg = await call('/auth/register-provider', { method: 'POST', body: { name: 'تجربة', phone: '07701112233', password: 'secret1', providerName: 'مولدة تجربة', kind: 'generator', unit_price: 10000 } });
  assert.equal(reg.status, 200); const T = reg.data.token;
  const bad = await call('/auth/register-provider', { method: 'POST', body: { name: 'x', phone: '123', password: 'secret1', providerName: 'y', kind: 'generator' } });
  assert.equal(bad.status, 400);
  const s = await call('/p/subscribers', { method: 'POST', token: T, body: { name: 'أبو أحمد', phone: '07809998877', units: 5 } });
  assert.equal(s.status, 200);
  const g = await call('/p/invoices/generate', { method: 'POST', token: T, body: {} });
  assert.equal(g.data.created, 1);
  const again = await call('/p/invoices/generate', { method: 'POST', token: T, body: {} });
  assert.equal(again.data.created, 0, 'no duplicate invoices');
  const inv = (await call('/p/invoices', { token: T })).data[0];
  assert.equal(inv.amount, 50000);
  const cash = await call(`/p/invoices/${inv.id}/cash`, { method: 'POST', token: T, body: { amount: 20000 } });
  assert.equal(cash.data.status, 'partial');
  const pay = await call(`/public/invoice/${inv.code}/pay`, { method: 'POST', body: { method: 'mock' } });
  assert.equal(pay.data.amount, 30000); assert.ok(pay.data.fee > 0);
  await call(`/pay/mock/${pay.data.paymentId}/confirm`, { method: 'POST', body: {} });
  const pub = await call(`/public/invoice/${inv.code}`);
  assert.equal(pub.data.status, 'paid');
  // subscriber sees it via OTP
  const o = await call('/auth/otp/request', { method: 'POST', body: { phone: '07809998877' } });
  const v = await call('/auth/otp/verify', { method: 'POST', body: { phone: '07809998877', code: o.data.devCode } });
  const home = await call('/s/home', { token: v.data.token });
  assert.equal(home.data.subscriptions.length, 1);
  // subscriber cannot access provider API
  assert.equal((await call('/p/summary', { token: v.data.token })).status, 403);
  // plan purchase extends plan
  const plan = await call('/p/plan/checkout', { method: 'POST', token: T, body: { plan: 'pro', months: 1, method: 'mock' } });
  await call(`/pay/mock/${plan.data.paymentId}/confirm`, { method: 'POST', body: {} });
  assert.equal((await call('/p/me', { token: T })).data.provider.plan, 'pro');
});
