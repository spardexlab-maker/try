// «عزيمة» — دعوات إلكترونية متحركة للأعراس والمناسبات مع تأكيد الحضور
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const { db, hashPassword, tx } = require('./db');

const one = (sql, ...a) => db.prepare(sql).get(...a);
const all = (sql, ...a) => db.prepare(sql).all(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);

// الأسعار بالدينار — باقة العرس (مشية + حنة + عرس) أرخص من شرائها منفصلة
const PRICES = {
  single: { name: 'مناسبة واحدة', price: 15000 },
  bundle: { name: 'باقة العرس (مشية + حنة + عرس)', price: 30000, was: 45000 },
  business: { name: 'افتتاح / شركات', price: 25000 },
};
const FREE_RSVP_LIMIT = 20;
const KINDS = ['wedding', 'henna', 'mashya', 'engagement', 'opening', 'graduation', 'birthday', 'aqiqa', 'other'];
const PRESET_MUSIC = ['oud', 'qanun', 'zaffa', 'piano'];

// نفس قاعدة الواجهة: التصاميم المجانية = أول 4 ألوان × أول 3 أنماط × الفتحتين = 24
const parseDesign = (id) => { const m = /^p(\d+)-s(\d+)-o(\d+)$/.exec(id || ''); return m ? { p: +m[1], s: +m[2], o: +m[3] } : null; };
const isFreeDesign = (id) => { const d = parseDesign(id); return !!d && d.p < 4 && d.s < 3; };
const validDesign = (id) => { const d = parseDesign(id); return !!d && d.p < 14 && d.s < 8 && d.o < 2; };

const UPLOAD_DIR = path.join(process.env.DATA_DIR || path.join(__dirname, '..', 'data'), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const slugGen = () => {
  let s;
  do { s = crypto.randomBytes(5).toString('base64url').replace(/[-_]/g, '').toLowerCase().slice(0, 7); } while (s.length < 6 || one('SELECT 1 FROM az_events WHERE slug=?', s));
  return s;
};

function cleanEvent(e) {
  if (!KINDS.includes(e.kind)) throw Object.assign(new Error('نوع المناسبة غير معروف'), { status: 400 });
  if (!validDesign(e.design)) throw Object.assign(new Error('التصميم غير صالح'), { status: 400 });
  const fields = typeof e.fields === 'object' && e.fields ? e.fields : {};
  for (const k of Object.keys(fields)) fields[k] = String(fields[k] ?? '').slice(0, 300);
  const music = e.music && (PRESET_MUSIC.includes(e.music) || /^\/uploads\/[\w.-]+$/.test(e.music)) ? e.music : null;
  const photo = e.photo_url && /^\/uploads\/[\w.-]+$/.test(e.photo_url) ? e.photo_url : null;
  return {
    kind: e.kind, audience: ['all', 'men', 'women'].includes(e.audience) ? e.audience : 'all', lang: ['ar', 'en', 'ku'].includes(e.lang) ? e.lang : 'ar',
    design: e.design, header: String(e.header || '').slice(0, 30) || null, text_id: String(e.text_id || '').slice(0, 30) || null,
    custom_text: e.custom_text ? String(e.custom_text).slice(0, 2000) : null, fields: JSON.stringify(fields), photo_url: photo, music, rsvp: e.rsvp === false ? 0 : 1,
  };
}
// هل المناسبة تستخدم ميزات مدفوعة؟
const usesPremium = (e) => !isFreeDesign(e.design) || !!e.music || !!e.photo_url;

module.exports = function mountAzima(app, { auth, wrap, bad, normPhone, sign, startPayment }) {
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d' }));

  app.post('/api/auth/register-host', wrap((req, res) => {
    const phone = normPhone(req.body.phone);
    const name = String(req.body.name || '').trim();
    if (!phone) throw bad('رقم هاتف عراقي غير صالح (07XXXXXXXXX)');
    if (!name || (req.body.password || '').length < 6) throw bad('الاسم وكلمة مرور (6 أحرف على الأقل) مطلوبة');
    if (one('SELECT id FROM users WHERE phone=?', phone)) throw bad('الرقم مسجل مسبقاً — سجّل دخول');
    const id = run("INSERT INTO users(phone,name,role,password_hash) VALUES(?,?,'host',?)", phone, name, hashPassword(req.body.password)).lastInsertRowid;
    const u = one('SELECT * FROM users WHERE id=?', id);
    res.json({ token: sign(u), user: { id: u.id, name: u.name, role: u.role, phone: u.phone } });
  }));

  app.get('/api/az/meta', (req, res) => res.json({ prices: PRICES, freeRsvpLimit: FREE_RSVP_LIMIT }));

  // ───── صفحة الدعوة العامة ─────
  const publicEvent = (slug) => {
    const e = one('SELECT e.*, p.paid, p.type FROM az_events e JOIN az_packages p ON p.id=e.package_id WHERE e.slug=?', slug);
    if (!e) throw bad('الدعوة غير موجودة', 404);
    return e;
  };
  app.get('/api/az/i/:slug', wrap((req, res) => {
    const e = publicEvent(req.params.slug);
    const locked = !e.paid && usesPremium(e);
    if (!req.query.preview) run('UPDATE az_events SET views=views+1 WHERE id=?', e.id);
    const stats = one('SELECT COUNT(*) c, COALESCE(SUM(CASE WHEN attending=1 THEN count END),0) guests FROM az_rsvps WHERE event_id=?', e.id);
    // الدعوات الأخرى بنفس الباقة (مثلاً الحنة والعرس) ونفس الجمهور
    const siblings = all('SELECT slug, kind, fields FROM az_events WHERE package_id=? AND id!=? AND audience IN (?,\'all\')', e.package_id, e.id, e.audience)
      .map((s) => ({ slug: s.slug, kind: s.kind, date: JSON.parse(s.fields).date || null }));
    res.json({
      slug: e.slug, kind: e.kind, audience: e.audience, lang: e.lang, design: e.design, header: e.header, text_id: e.text_id, custom_text: e.custom_text,
      fields: JSON.parse(e.fields), photo_url: e.paid ? e.photo_url : null, music: e.paid ? e.music : null, rsvp: !!e.rsvp,
      premium: !!e.paid, locked, rsvpFull: !e.paid && stats.c >= FREE_RSVP_LIMIT, siblings,
    });
  }));
  app.post('/api/az/i/:slug/rsvp', wrap((req, res) => {
    const e = publicEvent(req.params.slug);
    if (!e.rsvp) throw bad('تأكيد الحضور غير مفعّل');
    if (!e.paid && usesPremium(e)) throw bad('الدعوة غير مفعّلة بعد');
    const name = String(req.body.name || '').trim().slice(0, 60);
    if (!name) throw bad('اكتب اسمك');
    const count = Math.max(1, Math.min(20, Number(req.body.count) || 1));
    const attending = req.body.attending === false ? 0 : 1;
    const device = String(req.body.device || '').slice(0, 40) || null;
    const phone = req.body.phone ? normPhone(req.body.phone) : null;
    const message = String(req.body.message || '').trim().slice(0, 300) || null;
    // نفس الجهاز يعدّل رده بدل ما يكرر
    const prev = device && one('SELECT id FROM az_rsvps WHERE event_id=? AND device=?', e.id, device);
    if (prev) run('UPDATE az_rsvps SET name=?, phone=?, attending=?, count=?, message=? WHERE id=?', name, phone, attending, count, message, prev.id);
    else {
      if (!e.paid && one('SELECT COUNT(*) c FROM az_rsvps WHERE event_id=?', e.id).c >= FREE_RSVP_LIMIT) throw bad('وصلت الدعوة حد تأكيدات النسخة المجانية — بلّغ صاحب الدعوة', 402);
      run('INSERT INTO az_rsvps(event_id,name,phone,attending,count,message,device) VALUES(?,?,?,?,?,?,?)', e.id, name, phone, attending, count, message, device);
    }
    res.json({ ok: true });
  }));

  // ───── حساب صاحب الدعوة ─────
  const H = express.Router();
  H.use(auth('host', 'admin'));
  const ownPackage = (req, id) => { const p = one('SELECT * FROM az_packages WHERE id=? AND owner_id=?', id, req.user.id); if (!p) throw bad('غير موجود', 404); return p; };
  const ownEvent = (req, id) => { const e = one('SELECT e.*, p.owner_id, p.paid FROM az_events e JOIN az_packages p ON p.id=e.package_id WHERE e.id=?', id); if (!e || e.owner_id !== req.user.id) throw bad('غير موجود', 404); return e; };

  H.get('/packages', wrap((req, res) => {
    const pkgs = all('SELECT * FROM az_packages WHERE owner_id=? ORDER BY id DESC', req.user.id);
    res.json(pkgs.map((p) => ({
      ...p, price: PRICES[p.type].price,
      events: all(`SELECT e.*, (SELECT COALESCE(SUM(CASE WHEN attending=1 THEN count END),0) FROM az_rsvps r WHERE r.event_id=e.id) guests,
        (SELECT COUNT(*) FROM az_rsvps r WHERE r.event_id=e.id) responses,
        (SELECT COUNT(*) FROM az_rsvps r WHERE r.event_id=e.id AND attending=0) declined
        FROM az_events e WHERE package_id=? ORDER BY id`, p.id).map((e) => ({ ...e, fields: JSON.parse(e.fields), needsPayment: !p.paid && usesPremium(e) })),
    })));
  }));

  H.post('/packages', wrap((req, res) => {
    const type = PRICES[req.body.type] ? req.body.type : 'single';
    const events = Array.isArray(req.body.events) ? req.body.events.slice(0, 12) : [];
    if (!events.length) throw bad('أضف مناسبة واحدة على الأقل');
    const clean = events.map(cleanEvent);
    const id = tx(() => {
      const pid = run('INSERT INTO az_packages(owner_id,type,title) VALUES(?,?,?)', req.user.id, type, String(req.body.title || 'دعوتي').slice(0, 80)).lastInsertRowid;
      for (const e of clean) {
        run(`INSERT INTO az_events(package_id,slug,kind,audience,lang,design,header,text_id,custom_text,fields,photo_url,music,rsvp) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          pid, slugGen(), e.kind, e.audience, e.lang, e.design, e.header, e.text_id, e.custom_text, e.fields, e.photo_url, e.music, e.rsvp);
      }
      return pid;
    });
    res.json({ id });
  }));

  H.put('/events/:id', wrap((req, res) => {
    const old = ownEvent(req, req.params.id);
    const e = cleanEvent({ ...old, fields: JSON.parse(old.fields), ...req.body });
    run('UPDATE az_events SET kind=?,audience=?,lang=?,design=?,header=?,text_id=?,custom_text=?,fields=?,photo_url=?,music=?,rsvp=? WHERE id=?',
      e.kind, e.audience, e.lang, e.design, e.header, e.text_id, e.custom_text, e.fields, e.photo_url, e.music, e.rsvp, old.id);
    res.json({ ok: true });
  }));
  H.post('/events/:id/duplicate', wrap((req, res) => {
    const e = ownEvent(req, req.params.id);
    const audience = ['all', 'men', 'women'].includes(req.body.audience) ? req.body.audience : e.audience;
    const slug = slugGen();
    run(`INSERT INTO az_events(package_id,slug,kind,audience,lang,design,header,text_id,custom_text,fields,photo_url,music,rsvp)
      SELECT package_id,?,kind,?,lang,design,header,text_id,custom_text,fields,photo_url,music,rsvp FROM az_events WHERE id=?`, slug, audience, e.id);
    res.json({ slug });
  }));
  H.delete('/events/:id', wrap((req, res) => { const e = ownEvent(req, req.params.id); run('DELETE FROM az_events WHERE id=?', e.id); res.json({ ok: true }); }));
  H.delete('/packages/:id', wrap((req, res) => { const p = ownPackage(req, req.params.id); run('DELETE FROM az_packages WHERE id=?', p.id); res.json({ ok: true }); }));

  H.get('/events/:id/rsvps', wrap((req, res) => {
    const e = ownEvent(req, req.params.id);
    res.json(all('SELECT id,name,phone,attending,count,message,created_at FROM az_rsvps WHERE event_id=? ORDER BY id DESC', e.id));
  }));

  // رفع صورة أو صوت (base64) — حد 8MB
  H.post('/upload', express.json({ limit: '12mb' }), wrap((req, res) => {
    const m = /^data:(image\/(png|jpeg|webp)|audio\/(mpeg|mp3|mp4|aac|ogg|wav|x-m4a|webm));base64,(.+)$/.exec(req.body.data || '');
    if (!m) throw bad('نوع الملف غير مدعوم — صورة (JPG/PNG) أو صوت (MP3/M4A)');
    const buf = Buffer.from(m[4], 'base64');
    if (buf.length > 8 * 1024 * 1024) throw bad('الملف أكبر من 8 ميغا');
    const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[m[1]] || (m[1].includes('mp4') || m[1].includes('m4a') || m[1].includes('aac') ? 'm4a' : m[1].includes('ogg') ? 'ogg' : m[1].includes('wav') ? 'wav' : m[1].includes('webm') ? 'webm' : 'mp3');
    const name = `${req.user.id}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
    res.json({ url: `/uploads/${name}` });
  }));

  H.post('/packages/:id/checkout', wrap(async (req, res) => {
    const p = ownPackage(req, req.params.id);
    if (p.paid) throw bad('الباقة مفعّلة مسبقاً');
    res.json(await startPayment({ purpose: 'azima', amount: PRICES[p.type].price, method: req.body.method, meta: { packageId: p.id }, description: `Azima ${PRICES[p.type].name}` }));
  }));

  app.use('/api/az', H);
  return { PRICES, isFreeDesign };
};
