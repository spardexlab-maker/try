// «دوري» — طابور العيادات المباشر
// المريض يتابع دوره من موبايله، والسكرتير يدير الطابور بضغطة، وشاشة TV بالعيادة.
const crypto = require('crypto');
const express = require('express');
const { db, hashPassword, tx } = require('./db');
const { CLINIC_PLANS, SPECIALTIES, GOVERNORATES } = require('./constants');

// يوم العمل بتوقيت بغداد (UTC+3)
const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const nowSql = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
const one = (sql, ...a) => db.prepare(sql).get(...a);
const all = (sql, ...a) => db.prepare(sql).all(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);

function clinicPlan(c) {
  if (c.plan_until && new Date(c.plan_until) < new Date()) return CLINIC_PLANS.expired;
  return CLINIC_PLANS[c.plan] || CLINIC_PLANS.trial;
}

// ───── البث المباشر (Server-Sent Events) ─────
const streams = new Map(); // clinicId -> Set(res)
function publicState(clinicId) {
  const c = one('SELECT * FROM clinics WHERE id=?', clinicId);
  const day = today();
  const rows = all("SELECT number, status, source FROM tickets WHERE clinic_id=? AND day=? AND status IN ('waiting','called') ORDER BY number", clinicId, day);
  const current = rows.find((r) => r.status === 'called')?.number ?? null;
  const waiting = rows.filter((r) => r.status === 'waiting').map((r) => r.number);
  const done = one("SELECT COUNT(*) c FROM tickets WHERE clinic_id=? AND day=? AND status='done'", clinicId, day).c;
  const onlineToday = one("SELECT COUNT(*) c FROM tickets WHERE clinic_id=? AND day=? AND source='online' AND status!='cancelled'", clinicId, day).c;
  const plan = clinicPlan(c);
  return {
    clinic: {
      slug: c.slug, name: c.name, doctor_name: c.doctor_name, specialty: c.specialty, governorate: c.governorate,
      area: c.area, address: c.address, phone: c.phone, hours: c.hours, fee: c.fee,
    },
    isOpen: !!c.is_open && !plan.expired,
    onlineOpen: !!c.is_open && !!c.online_booking && plan.online && onlineToday < c.max_online,
    current, waiting, done, avgMinutes: Math.round(c.avg_minutes * 10) / 10, at: Date.now(),
  };
}
function broadcast(clinicId) {
  const set = streams.get(clinicId);
  if (!set || !set.size) return;
  const data = `data: ${JSON.stringify(publicState(clinicId))}\n\n`;
  for (const res of set) res.write(data);
}

// متوسط وقت المريض من آخر 10 معاينات اليوم (بين 2 و 60 دقيقة)
function updateAvg(clinicId) {
  const rows = all("SELECT called_at, done_at FROM tickets WHERE clinic_id=? AND day=? AND status='done' AND called_at IS NOT NULL ORDER BY done_at DESC LIMIT 10", clinicId, today());
  const mins = rows.map((r) => (new Date(r.done_at + 'Z') - new Date(r.called_at + 'Z')) / 60000).filter((m) => m >= 1 && m <= 90);
  if (mins.length < 2) return;
  const avg = Math.min(60, Math.max(2, mins.reduce((a, b) => a + b, 0) / mins.length));
  run('UPDATE clinics SET avg_minutes=? WHERE id=?', avg, clinicId);
}

function newTicket(clinicId, { name, phone, source }) {
  return tx(() => {
    const day = today();
    const n = one('SELECT COALESCE(MAX(number),0)+1 n FROM tickets WHERE clinic_id=? AND day=?', clinicId, day).n;
    const token = crypto.randomBytes(9).toString('base64url');
    const id = run('INSERT INTO tickets(clinic_id,day,number,name,phone,source,token) VALUES(?,?,?,?,?,?,?)', clinicId, day, n, name, phone, source, token).lastInsertRowid;
    return one('SELECT * FROM tickets WHERE id=?', id);
  });
}

function slugify(s) {
  const base = String(s).trim().toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'clinic';
  let slug = base, i = 1;
  while (one('SELECT id FROM clinics WHERE slug=?', slug)) slug = `${base}-${++i}`;
  return slug;
}

module.exports = function mountDawri(app, { auth, wrap, bad, normPhone, sign, startPayment, baseUrl }) {
  // ───── تسجيل عيادة ─────
  app.post('/api/auth/register-clinic', wrap((req, res) => {
    const { name, password, clinicName, doctorName, specialty, governorate, area } = req.body;
    const phone = normPhone(req.body.phone);
    if (!phone) throw bad('رقم هاتف عراقي غير صالح (07XXXXXXXXX)');
    if (!name || !clinicName || !doctorName || !password || password.length < 6) throw bad('أكمل الحقول — كلمة المرور 6 أحرف على الأقل');
    if (one('SELECT id FROM users WHERE phone=?', phone)) throw bad('الرقم مسجل مسبقاً');
    const u = tx(() => {
      const uid = run("INSERT INTO users(phone,name,role,password_hash) VALUES(?,?,'doctor',?)", phone, name, hashPassword(password)).lastInsertRowid;
      const cid = run('INSERT INTO clinics(owner_id,slug,name,doctor_name,specialty,governorate,area,phone,plan,plan_until) VALUES(?,?,?,?,?,?,?,?,?,?)',
        uid, slugify(clinicName), clinicName, doctorName, SPECIALTIES.includes(specialty) ? specialty : 'طب عام', GOVERNORATES.includes(governorate) ? governorate : 'بغداد', area || '', phone,
        'trial', new Date(Date.now() + 30 * 864e5).toISOString()).lastInsertRowid;
      run('UPDATE users SET clinic_id=? WHERE id=?', cid, uid);
      return one('SELECT * FROM users WHERE id=?', uid);
    });
    res.json({ token: sign(u), user: { id: u.id, name: u.name, role: u.role, phone: u.phone } });
  }));

  // ───── عام: صفحة العيادة، البث، التذكرة، الحجز، الدليل ─────
  const byslug = (slug) => { const c = one('SELECT * FROM clinics WHERE slug=?', slug); if (!c) throw bad('العيادة غير موجودة', 404); return c; };

  app.get('/api/q/meta', (req, res) => res.json({ specialties: SPECIALTIES, governorates: GOVERNORATES, plans: CLINIC_PLANS }));

  app.get('/api/q/directory', wrap((req, res) => {
    const { gov, spec, q } = req.query;
    const rows = all(`SELECT id FROM clinics WHERE (? IS NULL OR governorate=?) AND (? IS NULL OR specialty=?) AND (? IS NULL OR name LIKE ? OR doctor_name LIKE ? OR area LIKE ?)
      ORDER BY is_open DESC, id DESC LIMIT 60`, gov || null, gov || null, spec || null, spec || null, q || null, `%${q}%`, `%${q}%`, `%${q}%`);
    res.json(rows.map((r) => { const s = publicState(r.id); return { ...s.clinic, isOpen: s.isOpen, onlineOpen: s.onlineOpen, waiting: s.waiting.length, current: s.current, avgMinutes: s.avgMinutes }; }));
  }));

  app.get('/api/q/c/:slug', wrap((req, res) => res.json(publicState(byslug(req.params.slug).id))));

  app.get('/api/q/c/:slug/stream', wrap((req, res) => {
    const c = byslug(req.params.slug);
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write(`data: ${JSON.stringify(publicState(c.id))}\n\n`);
    if (!streams.has(c.id)) streams.set(c.id, new Set());
    streams.get(c.id).add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 25000);
    req.on('close', () => { clearInterval(ping); streams.get(c.id)?.delete(res); });
  }));

  app.post('/api/q/c/:slug/book', wrap((req, res) => {
    const c = byslug(req.params.slug);
    const st = publicState(c.id);
    if (!st.onlineOpen) throw bad('الحجز الإلكتروني مغلق حالياً لهذه العيادة');
    const name = String(req.body.name || '').trim().slice(0, 60);
    const phone = normPhone(req.body.phone);
    if (!name || !phone) throw bad('الاسم ورقم الهاتف مطلوبين');
    const dup = one("SELECT token FROM tickets WHERE clinic_id=? AND day=? AND phone=? AND status IN ('waiting','called')", c.id, today(), phone);
    if (dup) return res.json({ token: dup.token, existing: true });
    const t = newTicket(c.id, { name, phone, source: 'online' });
    broadcast(c.id);
    res.json({ token: t.token });
  }));

  app.get('/api/q/t/:token', wrap((req, res) => {
    const t = one('SELECT * FROM tickets WHERE token=?', req.params.token);
    if (!t) throw bad('الرقم غير موجود', 404);
    const c = one('SELECT slug FROM clinics WHERE id=?', t.clinic_id);
    res.json({ number: t.number, name: t.name, status: t.status, day: t.day, isToday: t.day === today(), slug: c.slug });
  }));
  app.post('/api/q/t/:token/cancel', wrap((req, res) => {
    const t = one("SELECT * FROM tickets WHERE token=? AND status='waiting'", req.params.token);
    if (!t) throw bad('ما يمكن الإلغاء', 400);
    run("UPDATE tickets SET status='cancelled' WHERE id=?", t.id);
    broadcast(t.clinic_id);
    res.json({ ok: true });
  }));

  // ───── لوحة العيادة (الطبيب والسكرتير) ─────
  const Q = express.Router();
  Q.use(auth('doctor', 'secretary'));
  const clinicOf = (req) => { const c = one('SELECT * FROM clinics WHERE id=?', req.user.clinic_id); if (!c) throw bad('لا توجد عيادة', 404); return c; };
  const doctorOnly = (req, res, next) => (req.user.role === 'doctor' ? next() : res.status(403).json({ error: 'للطبيب فقط' }));
  const waLink = (req, c, t) => {
    if (!t.phone) return null;
    const text = `أهلاً ${t.name} 🌿\nرقمك بعيادة ${c.doctor_name} هو *${t.number}*.\nتابع دورك مباشرة وتعال قبل دورك بشوية 👇\n${baseUrl(req)}/t/${t.token}`;
    return `https://wa.me/${t.phone}?text=${encodeURIComponent(text)}`;
  };

  Q.get('/me', wrap((req, res) => { const c = clinicOf(req); res.json({ clinic: c, plan: clinicPlan(c), role: req.user.role }); }));

  Q.get('/today', wrap((req, res) => {
    const c = clinicOf(req);
    const rows = all('SELECT * FROM tickets WHERE clinic_id=? AND day=? ORDER BY number', c.id, today());
    res.json({ state: publicState(c.id), tickets: rows.map((t) => ({ ...t, wa: waLink(req, c, t) })) });
  }));

  Q.post('/tickets', wrap((req, res) => {
    const c = clinicOf(req);
    if (clinicPlan(c).expired) throw bad('اشتراك العيادة منتهي — جدّد من الإعدادات', 402);
    const name = String(req.body.name || '').trim().slice(0, 60) || 'مراجع';
    const phone = req.body.phone ? normPhone(req.body.phone) : null;
    if (req.body.phone && !phone) throw bad('رقم الهاتف غير صالح');
    const t = newTicket(c.id, { name, phone, source: 'desk' });
    broadcast(c.id);
    res.json({ ...t, wa: waLink(req, c, t) });
  }));

  // التالي: ينهي الحالي ويستدعي أصغر رقم منتظر
  Q.post('/next', wrap((req, res) => {
    const c = clinicOf(req);
    const day = today();
    const called = tx(() => {
      run("UPDATE tickets SET status='done', done_at=? WHERE clinic_id=? AND day=? AND status='called'", nowSql(), c.id, day);
      const nxt = one("SELECT * FROM tickets WHERE clinic_id=? AND day=? AND status='waiting' ORDER BY number LIMIT 1", c.id, day);
      if (nxt) run("UPDATE tickets SET status='called', called_at=? WHERE id=?", nowSql(), nxt.id);
      return nxt;
    });
    updateAvg(c.id);
    broadcast(c.id);
    res.json({ called });
  }));
  Q.post('/skip', wrap((req, res) => {
    const c = clinicOf(req);
    run("UPDATE tickets SET status='skipped' WHERE clinic_id=? AND day=? AND status='called'", c.id, today());
    const nxt = one("SELECT * FROM tickets WHERE clinic_id=? AND day=? AND status='waiting' ORDER BY number LIMIT 1", c.id, today());
    if (nxt) run("UPDATE tickets SET status='called', called_at=? WHERE id=?", nowSql(), nxt.id);
    broadcast(c.id);
    res.json({ called: nxt });
  }));
  Q.post('/tickets/:id/:action', wrap((req, res) => {
    const c = clinicOf(req);
    const t = one('SELECT * FROM tickets WHERE id=? AND clinic_id=?', req.params.id, c.id);
    if (!t) throw bad('غير موجود', 404);
    const map = { recall: 'waiting', cancel: 'cancelled' };
    const st = map[req.params.action];
    if (!st) throw bad('إجراء غير معروف');
    run('UPDATE tickets SET status=? WHERE id=?', st, t.id);
    broadcast(c.id);
    res.json({ ok: true });
  }));

  Q.put('/open', wrap((req, res) => {
    const c = clinicOf(req);
    run('UPDATE clinics SET is_open=? WHERE id=?', req.body.is_open ? 1 : 0, c.id);
    broadcast(c.id);
    res.json({ ok: true });
  }));

  Q.put('/settings', doctorOnly, wrap((req, res) => {
    const c = clinicOf(req);
    const b = { ...c, ...req.body };
    run(`UPDATE clinics SET name=?, doctor_name=?, specialty=?, governorate=?, area=?, address=?, hours=?, fee=?, online_booking=?, max_online=? WHERE id=?`,
      String(b.name).slice(0, 80), String(b.doctor_name).slice(0, 80), SPECIALTIES.includes(b.specialty) ? b.specialty : c.specialty,
      GOVERNORATES.includes(b.governorate) ? b.governorate : c.governorate, b.area || '', b.address || '', b.hours || '', Number(b.fee) || 0,
      b.online_booking ? 1 : 0, Math.max(0, Math.min(200, Number(b.max_online) || 0)), c.id);
    broadcast(c.id);
    res.json(one('SELECT * FROM clinics WHERE id=?', c.id));
  }));

  Q.get('/stats', doctorOnly, wrap((req, res) => {
    const c = clinicOf(req);
    const days = all(`SELECT day, COUNT(*) total, SUM(status='done') done, SUM(source='online') online,
      AVG(CASE WHEN called_at IS NOT NULL THEN (julianday(called_at)-julianday(created_at))*1440 END) wait
      FROM tickets WHERE clinic_id=? GROUP BY day ORDER BY day DESC LIMIT 14`, c.id).reverse();
    res.json({ days, avgMinutes: c.avg_minutes, fee: c.fee });
  }));

  Q.get('/secretaries', doctorOnly, wrap((req, res) => res.json(all("SELECT id,name,phone FROM users WHERE role='secretary' AND clinic_id=?", clinicOf(req).id))));
  Q.post('/secretaries', doctorOnly, wrap((req, res) => {
    const c = clinicOf(req);
    const count = one("SELECT COUNT(*) c FROM users WHERE role='secretary' AND clinic_id=?", c.id).c;
    if (count >= clinicPlan(c).secretaries) throw bad('وصلت حد السكرتارية بخطتك', 402);
    const phone = normPhone(req.body.phone);
    if (!phone || !req.body.name || (req.body.password || '').length < 6) throw bad('الاسم والرقم وكلمة مرور (6+) مطلوبة');
    if (one('SELECT id FROM users WHERE phone=?', phone)) throw bad('الرقم مستخدم');
    const id = run("INSERT INTO users(phone,name,role,password_hash,clinic_id) VALUES(?,?,'secretary',?,?)", phone, req.body.name, hashPassword(req.body.password), c.id).lastInsertRowid;
    res.json({ id, name: req.body.name, phone });
  }));
  Q.delete('/secretaries/:id', doctorOnly, wrap((req, res) => { run("DELETE FROM users WHERE id=? AND role='secretary' AND clinic_id=?", req.params.id, clinicOf(req).id); res.json({ ok: true }); }));

  Q.post('/plan/checkout', doctorOnly, wrap(async (req, res) => {
    const c = clinicOf(req);
    const plan = CLINIC_PLANS[req.body.plan];
    const months = [1, 3, 12].includes(Number(req.body.months)) ? Number(req.body.months) : 1;
    if (!plan || !plan.price) throw bad('خطة غير صالحة');
    const discount = months === 12 ? 0.8 : months === 3 ? 0.9 : 1;
    const amount = Math.round((plan.price * months * discount) / 250) * 250;
    res.json(await startPayment({ purpose: 'clinic_plan', clinicId: c.id, amount, method: req.body.method, meta: { plan: req.body.plan, months }, description: `Dawri ${plan.name}` }));
  }));

  app.use('/api/q', Q);

  return { clinicPlan, publicState, broadcast, today };
};
