// لوحة إدارة عزيمة: صلاحيات، أرقام، تفعيل يدوي، تعديل الأسعار
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os'); const fs = require('fs'); const path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'azadmin-'));
process.env.AZIMA_ADMIN_PHONE = '07700000001';
const app = require('../src/index');
let srv, B;
const call = async (p, { method = 'GET', body, token } = {}) => {
  const r = await fetch(B + p, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
};
before(() => new Promise((ok) => { srv = app.listen(0, () => { B = `http://localhost:${srv.address().port}/api`; ok(); }); }));
after(() => srv.close());

test('admin dashboard', async () => {
  const admin = await call('/az/auth/register', { method: 'POST', body: { name: 'المدير', phone: '07700000001', password: 'secret1' } });
  assert.equal(admin.data.user.role, 'az_admin');
  const host = await call('/az/auth/register', { method: 'POST', body: { name: 'زبون', phone: '07700000002', password: 'secret1' } });
  assert.equal(host.data.user.role, 'host');
  const A = admin.data.token, H = host.data.token;
  assert.equal((await call('/az/admin/overview', { token: H })).status, 403, 'hosts cannot open admin');
  assert.equal((await call('/az/admin/overview')).status, 401);
  const pk = await call('/az/packages', { method: 'POST', token: H, body: { type: 'bundle', title: 'عرس', events: [{ kind: 'wedding', design: 'p5-s6-o0', fields: { groom: 'أ' } }] } });
  // prices editable
  const set = await call('/az/admin/settings', { method: 'PUT', token: A, body: { prices: { single: { price: 10000 }, bundle: { price: 25000 }, business: { price: 20000 } }, freeGuests: 30 } });
  assert.equal(set.data.prices.bundle.price, 25000); assert.equal(set.data.freeGuests, 30);
  assert.equal((await call('/az/meta')).data.prices.single.price, 10000);
  assert.equal((await call('/az/packages', { token: H })).data[0].price, 25000);
  // manual activation records a payment
  await call(`/az/admin/packages/${pk.data.id}/activate`, { method: 'POST', token: A, body: { note: 'نقدي — مكتب المنصور' } });
  assert.equal((await call('/az/packages', { token: H })).data[0].paid, 1);
  const ov = (await call('/az/admin/overview', { token: A })).data;
  assert.equal(ov.totals.users, 2); assert.equal(ov.totals.paidPkgs, 1);
  assert.equal(ov.revenue.total, 25000); assert.equal(ov.revenue.today, 25000);
  assert.equal(ov.series.length, 30); assert.equal(ov.series.at(-1).revenue, 25000);
  assert.equal(ov.funnel[2].v, 1);
  const users = (await call('/az/admin/users?q=زبون', { token: A })).data;
  assert.equal(users.length, 1); assert.equal(users[0].spent, 25000);
  const pkgs = (await call('/az/admin/packages?status=paid', { token: A })).data;
  assert.equal(pkgs.length, 1); assert.equal(pkgs[0].owner, 'زبون');
  // deactivate
  await call(`/az/admin/packages/${pk.data.id}/activate`, { method: 'POST', token: A, body: { paid: false } });
  assert.equal((await call('/az/admin/packages?status=unpaid', { token: A })).data.length, 1);
});

test('luxury designs: accepted, paid-only, surcharge applied', async () => {
  const h = (await call('/az/auth/register', { method: 'POST', body: { name: 'فاخر', phone: '07700000009', password: 'secret1' } })).data.token;
  const admin = (await call('/az/auth/login', { method: 'POST', body: { phone: '07700000001', password: 'secret1' } })).data.token;
  assert.equal((await call('/az/packages', { method: 'POST', token: h, body: { type: 'single', events: [{ kind: 'wedding', design: 'lux-99' }] } })).status, 400);
  const pk = await call('/az/packages', { method: 'POST', token: h, body: { type: 'single', title: 'فخم', events: [{ kind: 'wedding', design: 'lux-02', fields: { groom: 'أ' } }] } });
  assert.equal(pk.status, 200);
  const mine = (await call('/az/packages', { token: h })).data[0];
  const base = (await call('/az/meta')).data;
  assert.equal(mine.lux, true); assert.equal(mine.price, base.prices.single.price + base.luxExtra);
  assert.equal(mine.events[0].needsPayment, true);
  await call('/az/admin/settings', { method: 'PUT', token: admin, body: { luxExtra: 5000 } });
  assert.equal((await call('/az/packages', { token: h })).data[0].price, base.prices.single.price + 5000);
});

test('comp accounts: every new package is auto-activated', async () => {
  const admin = (await call('/az/auth/login', { method: 'POST', body: { phone: '07700000001', password: 'secret1' } })).data.token;
  const r = (await call('/az/auth/register', { method: 'POST', body: { name: 'تجربة', phone: 'vip@example.com', password: 'secret1' } })).data;
  const users = (await call('/az/admin/users?q=vip', { token: admin })).data;
  assert.equal(users[0].email, 'vip@example.com'); assert.equal(users[0].comp, 0);
  await call(`/az/admin/users/${r.user.id}/comp`, { method: 'POST', token: admin, body: { comp: true } });
  await call('/az/packages', { method: 'POST', token: r.token, body: { type: 'bundle', events: [{ kind: 'wedding', design: 'lux-01', music: 'oud', fields: { groom: 'أ' } }] } });
  const pk = (await call('/az/packages', { token: r.token })).data[0];
  assert.equal(pk.paid, 1); assert.equal(pk.events[0].needsPayment, false);
});
