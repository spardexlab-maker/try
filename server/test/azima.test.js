// اختبار «عزيمة»: تسجيل ← باقة عرس (رجال/نساء) ← قفل الميزات المدفوعة ← دفع ← تأكيد حضور
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os'); const fs = require('fs'); const path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'azima-'));
const app = require('../src/index');
let srv, B;
const call = async (p, { method = 'GET', body, token } = {}) => {
  const r = await fetch(B + p, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
};
before(() => new Promise((ok) => { srv = app.listen(0, () => { B = `http://localhost:${srv.address().port}/api`; ok(); }); }));
after(() => srv.close());

test('azima invitation flow', async () => {
  const reg = await call('/az/auth/register', { method: 'POST', body: { name: 'حسين', phone: '07709990000', password: 'secret1' } });
  assert.equal(reg.status, 200); const T = reg.data.token;
  const ev = (kind, audience, design, music = null) => ({ kind, audience, lang: 'ar', design, text_id: 'w1', fields: { groom: 'علي', bride: 'زهراء', date: '2030-05-01', time: '19:00' }, music });
  // free package: free design works publicly
  await call('/az/packages', { method: 'POST', token: T, body: { type: 'single', title: 'مجاني', events: [ev('wedding', 'all', 'p0-s0-o0')] } });
  // bundle with premium design + music → locked until paid
  const created = await call('/az/packages', { method: 'POST', token: T, body: { type: 'bundle', title: 'علي و زهراء', events: [ev('mashya', 'all', 'p5-s6-o1'), ev('wedding', 'men', 'p0-s6-o0', 'oud'), ev('wedding', 'women', 'p2-s7-o0')] } });
  assert.equal(created.status, 200);
  assert.equal((await call('/az/packages', { method: 'POST', token: T, body: { type: 'single', events: [{ ...ev('wedding', 'all', 'p99-s0-o0') }] } })).status, 400, 'invalid design rejected');
  const pkgs = (await call('/az/packages', { token: T })).data;
  const bundle = pkgs.find((p) => p.type === 'bundle');
  assert.equal(bundle.events.length, 3);
  assert.equal(bundle.price, 30000);
  const men = bundle.events.find((e) => e.audience === 'men');
  assert.equal(men.needsPayment, true);
  let pub = (await call(`/az/i/${men.slug}`)).data;
  assert.equal(pub.locked, true); assert.equal(pub.music, null, 'music hidden until paid');
  assert.equal((await call(`/az/i/${men.slug}/rsvp`, { method: 'POST', body: { name: 'x' } })).status, 400);
  // pay (mock)
  const pay = (await call(`/az/packages/${bundle.id}/checkout`, { method: 'POST', token: T, body: { method: 'mock' } })).data;
  assert.equal(pay.amount, 30000);
  await call(`/az/pay/${pay.paymentId}/mock`, { method: 'POST', body: {} });
  assert.equal((await call(`/az/pay/${pay.paymentId}`)).data.status, 'success');
  pub = (await call(`/az/i/${men.slug}`)).data;
  assert.equal(pub.locked, false); assert.equal(pub.music, 'oud');
  assert.ok(pub.siblings.some((s) => s.kind === 'mashya'), 'bundle siblings visible');
  assert.ok(!pub.siblings.some((s) => s.audience === 'women'), 'women invite not linked from men invite');
  // RSVP + same device updates instead of duplicating
  await call(`/az/i/${men.slug}/rsvp`, { method: 'POST', body: { name: 'أبو حيدر', count: 4, device: 'd1' } });
  await call(`/az/i/${men.slug}/rsvp`, { method: 'POST', body: { name: 'أبو حيدر', count: 5, device: 'd1' } });
  await call(`/az/i/${men.slug}/rsvp`, { method: 'POST', body: { name: 'سجاد', attending: false, device: 'd2' } });
  // login works, wrong password rejected
  assert.equal((await call('/az/auth/login', { method: 'POST', body: { phone: '07709990000', password: 'secret1' } })).status, 200);
  assert.equal((await call('/az/auth/login', { method: 'POST', body: { phone: '07709990000', password: 'nope' } })).status, 401);
  // provider tokens from other products can't access azima
  const after = (await call('/az/packages', { token: T })).data.find((p) => p.id === bundle.id).events.find((e) => e.id === men.id);
  assert.equal(after.guests, 5); assert.equal(after.responses, 2); assert.equal(after.declined, 1);
  // other hosts can't see the guest list
  const other = (await call('/az/auth/register', { method: 'POST', body: { name: 'غريب', phone: '07709990001', password: 'secret1' } })).data.token;
  assert.equal((await call(`/az/events/${men.id}/rsvps`, { token: other })).status, 404);
  // personal guest list: per-guest link, opened tracking, RSVP linking
  const add = await call(`/az/events/${men.id}/guests`, { method: 'POST', token: T, body: { guests: [{ name: 'أبو كرار', phone: '07801231231', seats: 3 }, { name: 'سيد جاسم' }, { name: '' }] } });
  assert.equal(add.data.added, 2);
  let gl = (await call(`/az/events/${men.id}/guests`, { token: T })).data;
  assert.equal(gl.length, 2); assert.ok(gl.every((g) => g.status === 'sent'));
  const karar = gl.find((g) => g.name === 'أبو كرار');
  const opened = (await call(`/az/i/${men.slug}?g=${karar.token}`)).data;
  assert.equal(opened.guest.name, 'أبو كرار'); assert.equal(opened.guest.seats, 3);
  assert.equal((await call(`/az/events/${men.id}/guests`, { token: T })).data.find((g) => g.id === karar.id).status, 'opened');
  await call(`/az/i/${men.slug}/rsvp`, { method: 'POST', body: { name: 'أبو كرار', count: 3, g: karar.token, device: 'kd' } });
  await call(`/az/i/${men.slug}/rsvp`, { method: 'POST', body: { name: 'أبو كرار', count: 2, g: karar.token, device: 'other-device' } });
  gl = (await call(`/az/events/${men.id}/guests`, { token: T })).data;
  const k2 = gl.find((g) => g.id === karar.id);
  assert.equal(k2.status, 'yes'); assert.equal(k2.count, 2, 'guest link updates same RSVP even from another device');
  assert.equal((await call(`/az/events/${men.id}/guests`, { token: other })).status, 404, 'other host cannot see guest list');
  assert.equal((await call(`/az/guests/${karar.id}`, { method: 'DELETE', token: other })).status, 404);
  const pk2 = (await call('/az/packages', { token: T })).data.find((p) => p.id === bundle.id).events.find((e) => e.id === men.id);
  assert.equal(pk2.invited, 2); assert.equal(pk2.opened, 1);
  // free events limited to 20 guests
  const freeEv = pkgs.find((p) => p.type === 'single').events[0];
  assert.equal((await call(`/az/events/${freeEv.id}/guests`, { method: 'POST', token: T, body: { guests: Array.from({ length: 21 }, (_, i) => ({ name: 'g' + i })) } })).status, 402);

  // free RSVP cap = 20
  const free = pkgs.find((p) => p.type === 'single').events[0];
  for (let i = 0; i < 20; i++) await call(`/az/i/${free.slug}/rsvp`, { method: 'POST', body: { name: 'g' + i, device: 'f' + i } });
  assert.equal((await call(`/az/i/${free.slug}/rsvp`, { method: 'POST', body: { name: 'late', device: 'late' } })).status, 402);
});
