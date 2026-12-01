// «وضع التجربة»: خادم وهمي داخل التطبيق — يخلي التطبيق يشتغل كامل على الهاتف بدون إنترنت أو خادم.
// يحاكي ضيوف يفتحون الدعوة ويأكدون بمرور الوقت حتى تشوف العدادات تتحرك.
import { store } from './storage';

const KEY = 'az.demo.db';
const LUX_EXTRA = 10000;
const priceOf = (p) => PRICES[p.type].price + (db.events.some((e) => e.package_id === p.id && /^lux-/.test(e.design || '')) ? LUX_EXTRA : 0);
const PRICES = { single: { name: 'مناسبة واحدة', price: 15000 }, bundle: { name: 'باقة العرس', price: 30000, was: 45000 }, business: { name: 'افتتاح', price: 25000 } };
const isFree = (id) => { const m = /^p(\d+)-s(\d+)/.exec(id || ''); return m && +m[1] < 4 && +m[2] < 3; };
const premium = (e) => !isFree(e.design) || !!e.music || !!e.photo_url;
const now = () => new Date().toISOString();
const rnd = () => Math.random().toString(36).slice(2, 9);
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

const NAMES = ['أبو حيدر', 'عائلة الجبوري', 'أم مصطفى', 'سجاد كريم', 'آل الربيعي', 'حسين علي', 'خالة زينب', 'عمار ستار', 'بيت أبو كرار', 'نور الهدى', 'السيد جاسم', 'أبو تبارك', 'رسل محمد', 'عائلة الخفاجي'];
const MSGS = ['ألف مبروك وبالرفاه والبنين 🤍', null, 'الله يتمم عليكم بخير', null, 'مبروك! جايين إن شاء الله', null, 'عقبال الذرية الصالحة'];

function seed() {
  const base = { groom: 'علي', bride: 'زهراء', groom_father: 'الحاج حسين الموسوي', bride_father: 'السيد كاظم الحسيني', family: 'الموسوي' };
  const ev = (id, kind, audience, design, text_id, f, music, n) => ({
    id, package_id: 1, slug: 'demo' + id, kind, audience, lang: 'ar', design, header: kind === 'wedding' ? 'rum21' : 'bism', text_id, custom_text: null,
    fields: { ...base, ...f }, photo_url: null, music, rsvp: true, views: 40 + n * 23, created_at: now(),
  });
  const events = [
    ev(1, 'mashya', 'all', 'p1-s1-o1', 'm1', { date: day(12), time: '17:00', venue: 'بيت السيد كاظم', address: 'بغداد — الكاظمية' }, 'oud', 1),
    ev(2, 'henna', 'women', 'p2-s2-o0', 'h1', { date: day(19), time: '18:30', venue: 'قاعة الياسمين', address: 'بغداد — زيونة' }, 'zaffa', 2),
    ev(3, 'wedding', 'men', 'p0-s6-o0', 'w1', { date: day(20), time: '19:30', venue: 'قاعة الماسة', address: 'بغداد — المنصور', note: 'جنة الأطفال منازلهم' }, 'qanun', 3),
  ];
  const rsvps = []; const guests = [];
  let rid = 1, gid = 1;
  events.forEach((e, i) => {
    for (let k = 0; k < 6 + i * 3; k++) rsvps.push({ id: rid++, event_id: e.id, name: NAMES[(k + i) % NAMES.length], attending: k % 7 === 6 ? 0 : 1, count: 1 + ((k * 3 + i) % 5), message: MSGS[k % MSGS.length], created_at: new Date(Date.now() - (k + 1) * 3600e3).toISOString() });
  });
  // قائمة مدعوين للعرس: بعضهم ما فتح، بعضهم فتح، وبعضهم أكد
  NAMES.slice(0, 10).forEach((name, k) => {
    const g = { id: gid++, event_id: 3, name, phone: '96477' + String(10000000 + k * 7919).slice(0, 8), token: rnd(), seats: 1 + (k % 4), opened_at: null, rsvp_id: null };
    if (k < 6) g.opened_at = new Date(Date.now() - k * 1800e3).toISOString();
    if (k < 3) { const r = { id: rid++, event_id: 3, name, attending: 1, count: g.seats, message: MSGS[k], created_at: now() }; rsvps.push(r); g.rsvp_id = r.id; }
    guests.push(g);
  });
  return { user: { id: 1, name: 'ضيف التجربة', phone: '9647700000000', role: 'host' }, packages: [{ id: 1, owner_id: 1, type: 'bundle', title: 'علي و زهراء', paid: 1, created_at: now() }], events, rsvps, guests, payments: [], seq: { pkg: 2, ev: 4, r: rid, g: gid, pay: 1 } };
}

let db = null;
async function load() { if (db) return db; try { db = JSON.parse(await store.get(KEY)) || seed(); } catch { db = seed(); } return db; }
async function save() { try { await store.set(KEY, JSON.stringify(db)); } catch {} }
export async function resetDemo() { db = seed(); await save(); }

// محاكاة الحياة: كل ما تتحدث الشاشة، ضيف يفتح الدعوة أو يأكد
function simulate() {
  const waiting = db.guests.filter((g) => !g.rsvp_id);
  if (!waiting.length || Math.random() < 0.35) return;
  const opened = waiting.find((g) => g.opened_at);
  if (opened && Math.random() < 0.6) {
    const r = { id: db.seq.r++, event_id: opened.event_id, name: opened.name, attending: Math.random() < 0.88 ? 1 : 0, count: opened.seats, message: MSGS[Math.floor(Math.random() * MSGS.length)], created_at: now() };
    db.rsvps.push(r); opened.rsvp_id = r.id;
  } else {
    const g = waiting.find((x) => !x.opened_at); if (g) g.opened_at = now();
  }
  const e = db.events.find((x) => x.id === (opened || waiting[0]).event_id); if (e) e.views += 1;
}

const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const eventStats = (e) => {
  const rs = db.rsvps.filter((r) => r.event_id === e.id);
  const gs = db.guests.filter((g) => g.event_id === e.id);
  const pkg = db.packages.find((p) => p.id === e.package_id);
  return { ...e, guests: rs.filter((r) => r.attending).reduce((s, r) => s + r.count, 0), responses: rs.length, declined: rs.filter((r) => !r.attending).length, invited: gs.length, opened: gs.filter((g) => g.opened_at).length, needsPayment: !pkg.paid && premium(e) };
};

export async function mockApi(path, method = 'GET', body = {}) {
  await load();
  await new Promise((ok) => setTimeout(ok, 180)); // إحساس طبيعي بالشبكة
  const m = (re) => re.exec(path);
  let r;
  if (path === '/az/meta') return { prices: PRICES, luxExtra: LUX_EXTRA, freeRsvpLimit: 20, db: 'demo', storage: 'demo', gateways: ['zaincash', 'fib', 'mock'] };
  if (path === '/az/auth/login' || path === '/az/auth/register') return { token: 'demo', user: db.user, demo: true };
  if (path === '/az/push-token') return { ok: true };
  if (path === '/az/upload') return { url: body.data };
  if (path === '/az/packages' && method === 'GET') {
    simulate(); await save();
    return [...db.packages].reverse().map((p) => ({ ...p, price: priceOf(p), lux: priceOf(p) > PRICES[p.type].price, events: db.events.filter((e) => e.package_id === p.id).map(eventStats) }));
  }
  if (path === '/az/packages' && method === 'POST') {
    const p = { id: db.seq.pkg++, owner_id: 1, type: body.type, title: body.title || 'دعوتي', paid: 0, created_at: now() };
    db.packages.push(p);
    for (const e of body.events) db.events.push({ ...e, id: db.seq.ev++, package_id: p.id, slug: 'demo' + rnd(), views: 0, created_at: now() });
    await save(); return { id: p.id };
  }
  if ((r = m(/^\/az\/events\/(\d+)$/))) {
    const i = db.events.findIndex((e) => e.id === +r[1]); if (i < 0) throw bad('غير موجود', 404);
    if (method === 'PUT') db.events[i] = { ...db.events[i], ...body };
    if (method === 'DELETE') db.events.splice(i, 1);
    await save(); return { ok: true };
  }
  if ((r = m(/^\/az\/packages\/(\d+)$/)) && method === 'DELETE') { db.packages = db.packages.filter((p) => p.id !== +r[1]); db.events = db.events.filter((e) => e.package_id !== +r[1]); await save(); return { ok: true }; }
  if ((r = m(/^\/az\/events\/(\d+)\/duplicate$/))) {
    const e = db.events.find((x) => x.id === +r[1]);
    db.events.push({ ...e, id: db.seq.ev++, audience: body.audience, slug: 'demo' + rnd(), views: 0 }); await save(); return { ok: true };
  }
  if ((r = m(/^\/az\/events\/(\d+)\/rsvps$/))) {
    simulate(); await save();
    return db.rsvps.filter((x) => x.event_id === +r[1]).sort((a, b) => b.id - a.id);
  }
  if ((r = m(/^\/az\/events\/(\d+)\/guests$/))) {
    const eid = +r[1];
    if (method === 'POST') {
      const list = (body.guests || []).filter((g) => String(g.name || '').trim());
      if (!list.length) throw bad('اكتب اسم واحد على الأقل');
      list.forEach((g) => db.guests.push({ id: db.seq.g++, event_id: eid, name: g.name.trim(), phone: g.phone ? '964' + String(g.phone).replace(/\D/g, '').replace(/^(964|0)/, '') : null, token: rnd(), seats: Number(g.seats) || 1, opened_at: null, rsvp_id: null }));
      await save(); return { added: list.length };
    }
    simulate(); await save();
    return db.guests.filter((g) => g.event_id === eid).sort((a, b) => b.id - a.id).map((g) => {
      const rv = db.rsvps.find((x) => x.id === g.rsvp_id);
      return { ...g, attending: rv?.attending, count: rv?.count, message: rv?.message, status: rv ? (rv.attending ? 'yes' : 'no') : g.opened_at ? 'opened' : 'sent' };
    });
  }
  if ((r = m(/^\/az\/guests\/(\d+)$/)) && method === 'DELETE') { db.guests = db.guests.filter((g) => g.id !== +r[1]); await save(); return { ok: true }; }
  if ((r = m(/^\/az\/packages\/(\d+)\/checkout$/))) {
    const p = db.packages.find((x) => x.id === +r[1]);
    const pay = { id: db.seq.pay++, package_id: p.id, amount: priceOf(p), status: 'success', method: body.method };
    db.payments.push(pay); p.paid = 1; await save();
    return { paymentId: pay.id, amount: pay.amount, redirectUrl: null, demo: true };
  }
  if ((r = m(/^\/az\/pay\/(\d+)$/))) return db.payments.find((x) => x.id === +r[1]) || { status: 'failed' };
  throw bad('غير متاح بوضع التجربة', 404);
}
