// «عزيمة» — دعوات إلكترونية متحركة مع تأكيد الحضور
// خدمة مستقلة: حساباتها، قاعدتها (Postgres/SQLite عبر azdb)، رفع الملفات، الدفع، وإشعارات الهاتف
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('./azdb');
const { hashPassword, verifyPassword } = require('./db');
const { gateways } = require('./payments');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me';
const PRICES = {
  single: { name: 'مناسبة واحدة', price: 15000 },
  bundle: { name: 'باقة العرس (مشية + حنة + عرس)', price: 30000, was: 45000 },
  business: { name: 'افتتاح / شركات', price: 25000 },
};
const FREE_RSVP_LIMIT = 20;
// إعدادات قابلة للتعديل من لوحة الإدارة (الأسعار والحدود) — مع ذاكرة مؤقتة 20 ثانية
const DEFAULTS = { prices: PRICES, freeRsvpLimit: FREE_RSVP_LIMIT, freeGuests: 20, maxGuests: 1500, luxExtra: 10000 };
let cache = { at: 0, v: null };
async function cfg() {
  if (cache.v && Date.now() - cache.at < 20000) return cache.v;
  const rows = await db.all('SELECT key, value FROM az_settings');
  const v = JSON.parse(JSON.stringify(DEFAULTS));
  for (const r of rows) {
    try {
      const val = JSON.parse(r.value);
      if (r.key === 'prices') for (const t of Object.keys(v.prices)) if (val[t]?.price > 0) v.prices[t] = { ...v.prices[t], ...val[t] };
      if (['freeRsvpLimit', 'freeGuests', 'maxGuests'].includes(r.key) && Number(val) > 0) v[r.key] = Number(val);
      if (r.key === 'luxExtra' && Number(val) >= 0) v.luxExtra = Number(val);
    } catch {}
  }
  cache = { at: Date.now(), v };
  return v;
}
const ADMIN_PHONE = () => (process.env.AZIMA_ADMIN_PHONE || '').replace(/\D/g, '').replace(/^0/, '964');
const KINDS = ['wedding', 'henna', 'mashya', 'engagement', 'opening', 'graduation', 'birthday', 'aqiqa', 'other'];
const PRESET_MUSIC = ['oud', 'qanun', 'zaffa', 'piano'];
const isTrack = (m) => /^t:[a-z0-9_]{2,20}$/.test(m || ''); // تسجيلات جاهزة بـ /music

const parseDesign = (id) => { const m = /^p(\d+)-s(\d+)-o(\d+)$/.exec(id || ''); return m ? { p: +m[1], s: +m[2], o: +m[3] } : null; };
const isLux = (id) => { const m = /^lux-(\d\d)$/.exec(id || ''); return !!m && +m[1] >= 1 && +m[1] <= 24; }; // المجموعة الفاخرة (مدفوعة دائماً)
const isFreeDesign = (id) => { const d = parseDesign(id); return !!d && d.p < 4 && d.s < 3; };
const validDesign = (id) => { if (isLux(id)) return true; const d = parseDesign(id); return !!d && d.p < 14 && d.s < 8 && d.o < 2; };
// سعر الباقة = السعر الأساسي + إضافة «فاخر» إذا أي دعوة بيها تصميم فاخر
async function packagePrice(p, events) {
  const c = await cfg();
  const evs = events || await db.all('SELECT design FROM az_events WHERE package_id=?', p.id);
  const lux = evs.some((e) => isLux(e.design));
  return { price: c.prices[p.type].price + (lux ? c.luxExtra : 0), lux, luxExtra: lux ? c.luxExtra : 0 };
}
const usesPremium = (e) => !isFreeDesign(e.design) || !!e.music || !!e.photo_url;

// ── التخزين: Supabase Storage إذا متوفر، وإلا قرص محلي
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = process.env.SUPABASE_BUCKET || 'azima';
const UPLOAD_DIR = path.join(process.env.DATA_DIR || path.join(__dirname, '..', 'data'), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const storageMode = () => (SB_URL && SB_KEY ? 'supabase' : 'disk');
const isOurFile = (u) => typeof u === 'string' && (/^\/uploads\/[\w.-]+$/.test(u) || (SB_URL && u.startsWith(`${SB_URL}/storage/v1/object/public/${BUCKET}/`) && /^[\w./:-]+$/.test(u)));
async function saveFile(buf, name, contentType) {
  if (storageMode() === 'supabase') {
    const r = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${name}`, {
      method: 'POST', headers: { ...(SB_KEY.startsWith('sb_') ? {} : { Authorization: `Bearer ${SB_KEY}` }), apikey: SB_KEY, 'Content-Type': contentType, 'x-upsert': 'false' }, body: buf,
    });
    if (!r.ok) throw Object.assign(new Error('تعذّر رفع الملف'), { status: 502 });
    return `${SB_URL}/storage/v1/object/public/${BUCKET}/${name}`;
  }
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
  return `/uploads/${name}`;
}

// ── إشعارات الهاتف (Expo Push — مجانية وبدون مفاتيح)
async function notifyOwner(ownerId, title, body, data) {
  try {
    const tokens = await db.all('SELECT token FROM az_push_tokens WHERE user_id=?', ownerId);
    if (!tokens.length) return;
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(tokens.map((t) => ({ to: t.token, title, body, sound: 'default', data }))),
    });
  } catch (e) { console.warn('push failed', e.message); }
}

const slugGen = async () => {
  for (;;) {
    const s = crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, '').toLowerCase().slice(0, 7);
    if (s.length >= 6 && !(await db.one('SELECT 1 x FROM az_events WHERE slug=?', s))) return s;
  }
};

function cleanEvent(e) {
  if (!KINDS.includes(e.kind)) throw Object.assign(new Error('نوع المناسبة غير معروف'), { status: 400 });
  if (!validDesign(e.design)) throw Object.assign(new Error('التصميم غير صالح'), { status: 400 });
  const fields = typeof e.fields === 'object' && e.fields ? { ...e.fields } : {};
  for (const k of Object.keys(fields)) fields[k] = String(fields[k] ?? '').slice(0, 300);
  return {
    kind: e.kind, audience: ['all', 'men', 'women'].includes(e.audience) ? e.audience : 'all', lang: ['ar', 'en', 'ku'].includes(e.lang) ? e.lang : 'ar',
    design: e.design, header: String(e.header || '').slice(0, 30) || null, text_id: String(e.text_id || '').slice(0, 30) || null,
    custom_text: e.custom_text ? String(e.custom_text).slice(0, 2000) : null, fields: JSON.stringify(fields),
    photo_url: isOurFile(e.photo_url) ? e.photo_url : null,
    music: e.music && (PRESET_MUSIC.includes(e.music) || isTrack(e.music) || isOurFile(e.music)) ? e.music : null,
    rsvp: e.rsvp === false || e.rsvp === 0 ? 0 : 1,
  };
}

module.exports = function mountAzima(app, { wrap, bad, normPhone, baseUrl }) {
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d' }));
  const sign = (u) => jwt.sign({ id: u.id, role: u.role === 'admin' ? 'az_admin' : 'host', az: 1 }, JWT_SECRET, { expiresIn: '90d' });
  const userOut = (u) => ({ id: u.id, name: u.name, role: u.role === 'admin' ? 'az_admin' : 'host', phone: u.phone, email: u.email || null });
  const normEmail = (e) => { const v = String(e || '').trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(v) && v.length <= 120 ? v : null; };
  const ADMIN_EMAIL = () => (process.env.AZIMA_ADMIN_EMAIL || '').trim().toLowerCase();

  // ───── الحسابات ─────
  app.post('/api/az/auth/register', wrap(async (req, res) => {
    // التسجيل برقم الهاتف أو بالإيميل (حقل phone يقبل الاثنين)
    const raw = String(req.body.email || req.body.phone || '');
    const email = raw.includes('@') ? normEmail(raw) : null;
    const phone = email ? (req.body.email && req.body.phone ? normPhone(req.body.phone) : null) : normPhone(raw);
    const name = String(req.body.name || '').trim().slice(0, 60);
    if (raw.includes('@') && !email) throw bad('الإيميل غير صالح');
    if (!email && !phone) throw bad('اكتب رقم هاتف عراقي (07XXXXXXXXX) أو إيميل');
    if (!name || (req.body.password || '').length < 6) throw bad('الاسم وكلمة مرور (6 أحرف على الأقل) مطلوبة');
    if (phone && await db.one('SELECT id FROM az_users WHERE phone=?', phone)) throw bad('الرقم مسجل مسبقاً — سجّل دخول');
    if (email && await db.one('SELECT id FROM az_users WHERE email=?', email)) throw bad('الإيميل مسجل مسبقاً — سجّل دخول');
    const admin = (phone && phone === ADMIN_PHONE()) || (email && email === ADMIN_EMAIL());
    const { id } = await db.run('INSERT INTO az_users(phone,email,name,password_hash,role) VALUES(?,?,?,?,?)', phone, email, name, hashPassword(req.body.password), admin ? 'admin' : 'host');
    const u = await db.one('SELECT * FROM az_users WHERE id=?', id);
    res.json({ token: sign(u), user: userOut(u) });
  }));
  app.post('/api/az/auth/login', wrap(async (req, res) => {
    const raw = String(req.body.email || req.body.phone || '');
    const email = raw.includes('@') ? normEmail(raw) : null;
    const phone = email ? null : normPhone(raw);
    const u = email ? await db.one('SELECT * FROM az_users WHERE email=?', email) : phone && (await db.one('SELECT * FROM az_users WHERE phone=?', phone));
    if (!u || !verifyPassword(req.body.password || '', u.password_hash)) throw bad('بيانات الدخول أو كلمة المرور غير صحيحة', 401);
    res.json({ token: sign(u), user: userOut(u) });
  }));
  // للتوافق مع الواجهة القديمة
  app.post('/api/auth/register-host', (req, res, next) => { req.url = '/api/az/auth/register'; next(); });

  app.get('/api/az/meta', wrap(async (req, res) => { const c = await cfg(); res.json({ prices: c.prices, luxExtra: c.luxExtra, freeRsvpLimit: c.freeRsvpLimit, freeGuests: c.freeGuests, storage: storageMode(), db: db.kind, gateways: Object.entries(gateways).filter(([, g]) => g.enabled()).map(([k]) => k) }); }));

  // ───── صفحة الدعوة العامة ─────
  const publicEvent = async (slug) => {
    const e = await db.one('SELECT e.*, p.paid, p.type, p.owner_id FROM az_events e JOIN az_packages p ON p.id=e.package_id WHERE e.slug=?', slug);
    if (!e) throw bad('الدعوة غير موجودة', 404);
    return e;
  };
  app.get('/api/az/i/:slug', wrap(async (req, res) => {
    const e = await publicEvent(req.params.slug);
    const locked = !e.paid && usesPremium(e);
    if (!req.query.preview) await db.run('UPDATE az_events SET views=views+1 WHERE id=?', e.id);
    // ضيف برابط شخصي: نرحّب باسمه ونسجّل إنه فتح الدعوة
    let guest = null;
    if (req.query.g) {
      const g = await db.one('SELECT id,name,seats,opened_at FROM az_guests WHERE token=? AND event_id=?', String(req.query.g), e.id);
      if (g) {
        guest = { name: g.name, seats: g.seats };
        if (!g.opened_at && !req.query.preview) await db.run('UPDATE az_guests SET opened_at=? WHERE id=?', new Date().toISOString(), g.id);
      }
    }
    const c = (await db.one('SELECT COUNT(*) AS c FROM az_rsvps WHERE event_id=?', e.id)).c;
    const siblings = (await db.all("SELECT slug, kind, fields FROM az_events WHERE package_id=? AND id<>? AND audience IN (?, 'all')", e.package_id, e.id, e.audience))
      .map((s) => ({ slug: s.slug, kind: s.kind, date: JSON.parse(s.fields).date || null }));
    res.json({
      slug: e.slug, kind: e.kind, audience: e.audience, lang: e.lang, design: e.design, header: e.header, text_id: e.text_id, custom_text: e.custom_text,
      fields: JSON.parse(e.fields), photo_url: e.paid ? e.photo_url : null, music: e.paid ? e.music : null, rsvp: !!e.rsvp,
      premium: !!e.paid, locked, rsvpFull: !e.paid && c >= (await cfg()).freeRsvpLimit, siblings, guest,
    });
  }));
  app.post('/api/az/i/:slug/rsvp', wrap(async (req, res) => {
    const e = await publicEvent(req.params.slug);
    if (!e.rsvp) throw bad('تأكيد الحضور غير مفعّل');
    if (!e.paid && usesPremium(e)) throw bad('الدعوة غير مفعّلة بعد');
    const name = String(req.body.name || '').trim().slice(0, 60);
    if (!name) throw bad('اكتب اسمك');
    const count = Math.max(1, Math.min(20, Number(req.body.count) || 1));
    const attending = req.body.attending === false ? 0 : 1;
    const device = String(req.body.device || '').slice(0, 60) || null;
    const phone = req.body.phone ? normPhone(req.body.phone) : null;
    const message = String(req.body.message || '').trim().slice(0, 300) || null;
    const guest = req.body.g ? await db.one('SELECT * FROM az_guests WHERE token=? AND event_id=?', String(req.body.g), e.id) : null;
    const prev = (guest?.rsvp_id && (await db.one('SELECT id FROM az_rsvps WHERE id=?', guest.rsvp_id))) || (device && (await db.one('SELECT id FROM az_rsvps WHERE event_id=? AND device=?', e.id, device)));
    let rsvpId;
    if (prev) { rsvpId = prev.id; await db.run('UPDATE az_rsvps SET name=?, phone=?, attending=?, count=?, message=? WHERE id=?', name, phone, attending, count, message, prev.id); }
    else {
      if (!e.paid && (await db.one('SELECT COUNT(*) AS c FROM az_rsvps WHERE event_id=?', e.id)).c >= (await cfg()).freeRsvpLimit) throw bad('وصلت الدعوة حد تأكيدات النسخة المجانية — بلّغ صاحب الدعوة', 402);
      rsvpId = (await db.run('INSERT INTO az_rsvps(event_id,name,phone,attending,count,message,device) VALUES(?,?,?,?,?,?,?)', e.id, name, phone, attending, count, message, device)).id;
    }
    if (guest && guest.rsvp_id !== rsvpId) await db.run('UPDATE az_guests SET rsvp_id=?, opened_at=COALESCE(opened_at, ?) WHERE id=?', rsvpId, new Date().toISOString(), guest.id);
    const total = (await db.one('SELECT COALESCE(SUM(CASE WHEN attending=1 THEN count ELSE 0 END),0) AS g FROM az_rsvps WHERE event_id=?', e.id)).g;
    notifyOwner(e.owner_id, attending ? `${name} أكّد الحضور 🤍` : `${name} اعتذر`, attending ? `${count} أشخاص · المجموع ${total} ضيف${message ? `\n💬 ${message}` : ''}` : (message || ''), { eventId: e.id });
    res.json({ ok: true });
  }));

  // ───── حساب صاحب الدعوة ─────
  const H = express.Router();
  H.use((req, res, next) => {
    try {
      const p = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), JWT_SECRET);
      if (!p.az) throw new Error();
      req.user = p; next();
    } catch { res.status(401).json({ error: 'سجّل الدخول من جديد' }); }
  });
  const ownPackage = async (req, id) => { const p = await db.one('SELECT * FROM az_packages WHERE id=? AND owner_id=?', id, req.user.id); if (!p) throw bad('غير موجود', 404); return p; };
  const ownEvent = async (req, id) => { const e = await db.one('SELECT e.*, p.owner_id, p.paid FROM az_events e JOIN az_packages p ON p.id=e.package_id WHERE e.id=?', id); if (!e || e.owner_id !== req.user.id) throw bad('غير موجود', 404); return e; };

  H.get('/me', wrap(async (req, res) => { const u = await db.one('SELECT * FROM az_users WHERE id=?', req.user.id); if (!u) throw bad('الحساب غير موجود', 401); res.json(userOut(u)); }));
  H.post('/push-token', wrap(async (req, res) => {
    const t = String(req.body.token || '');
    if (!/^Expo(nent)?PushToken\[[\w-]+\]$/.test(t)) throw bad('رمز غير صالح');
    await db.run('DELETE FROM az_push_tokens WHERE token=?', t);
    await db.run('INSERT INTO az_push_tokens(token,user_id) VALUES(?,?)', t, req.user.id);
    res.json({ ok: true });
  }));

  H.get('/packages', wrap(async (req, res) => {
    const pkgs = await db.all('SELECT * FROM az_packages WHERE owner_id=? ORDER BY id DESC', req.user.id);
    const out = [];
    for (const p of pkgs) {
      const events = await db.all(`SELECT e.*,
        (SELECT COALESCE(SUM(CASE WHEN attending=1 THEN count ELSE 0 END),0) FROM az_rsvps r WHERE r.event_id=e.id) AS guests,
        (SELECT COUNT(*) FROM az_rsvps r WHERE r.event_id=e.id) AS responses,
        (SELECT COUNT(*) FROM az_rsvps r WHERE r.event_id=e.id AND attending=0) AS declined,
        (SELECT COUNT(*) FROM az_guests g WHERE g.event_id=e.id) AS invited,
        (SELECT COUNT(*) FROM az_guests g WHERE g.event_id=e.id AND g.opened_at IS NOT NULL) AS opened
        FROM az_events e WHERE package_id=? ORDER BY id`, p.id);
      out.push({ ...p, ...(await packagePrice(p, events)), events: events.map((e) => ({ ...e, rsvp: !!e.rsvp, fields: JSON.parse(e.fields), needsPayment: !p.paid && usesPremium(e) })) });
    }
    res.json(out);
  }));

  H.post('/packages', wrap(async (req, res) => {
    const type = ['single', 'bundle', 'business'].includes(req.body.type) ? req.body.type : 'single';
    const events = Array.isArray(req.body.events) ? req.body.events.slice(0, 12) : [];
    if (!events.length) throw bad('أضف مناسبة واحدة على الأقل');
    const clean = events.map(cleanEvent);
    const id = await db.tx(async (t) => {
      // حساب «مفتوح بالكامل» (comp): كل دعواته مفعّلة تلقائياً بدون دفع
      const comp = (await t.one('SELECT comp FROM az_users WHERE id=?', req.user.id))?.comp ? 1 : 0;
      const { id: pid } = await t.run('INSERT INTO az_packages(owner_id,type,title,paid) VALUES(?,?,?,?)', req.user.id, type, String(req.body.title || 'دعوتي').slice(0, 80), comp);
      for (const e of clean) {
        await t.run(`INSERT INTO az_events(package_id,slug,kind,audience,lang,design,header,text_id,custom_text,fields,photo_url,music,rsvp) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          pid, await slugGen(), e.kind, e.audience, e.lang, e.design, e.header, e.text_id, e.custom_text, e.fields, e.photo_url, e.music, e.rsvp);
      }
      return pid;
    });
    res.json({ id });
  }));

  H.put('/events/:id', wrap(async (req, res) => {
    const old = await ownEvent(req, req.params.id);
    const e = cleanEvent({ ...old, fields: JSON.parse(old.fields), ...req.body });
    await db.run('UPDATE az_events SET kind=?,audience=?,lang=?,design=?,header=?,text_id=?,custom_text=?,fields=?,photo_url=?,music=?,rsvp=? WHERE id=?',
      e.kind, e.audience, e.lang, e.design, e.header, e.text_id, e.custom_text, e.fields, e.photo_url, e.music, e.rsvp, old.id);
    res.json({ ok: true });
  }));
  H.post('/events/:id/duplicate', wrap(async (req, res) => {
    const e = await ownEvent(req, req.params.id);
    const audience = ['all', 'men', 'women'].includes(req.body.audience) ? req.body.audience : e.audience;
    const slug = await slugGen();
    await db.run(`INSERT INTO az_events(package_id,slug,kind,audience,lang,design,header,text_id,custom_text,fields,photo_url,music,rsvp) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      e.package_id, slug, e.kind, audience, e.lang, e.design, e.header, e.text_id, e.custom_text, e.fields, e.photo_url, e.music, e.rsvp);
    res.json({ slug });
  }));
  H.delete('/events/:id', wrap(async (req, res) => { const e = await ownEvent(req, req.params.id); await db.run('DELETE FROM az_events WHERE id=?', e.id); res.json({ ok: true }); }));
  H.delete('/packages/:id', wrap(async (req, res) => { const p = await ownPackage(req, req.params.id); await db.run('DELETE FROM az_packages WHERE id=?', p.id); res.json({ ok: true }); }));

  // ───── قائمة المدعوين (رابط شخصي لكل ضيف) ─────
  H.get('/events/:id/guests', wrap(async (req, res) => {
    const e = await ownEvent(req, req.params.id);
    const rows = await db.all(`SELECT g.id, g.name, g.phone, g.token, g.seats, g.opened_at, r.attending, r.count, r.message
      FROM az_guests g LEFT JOIN az_rsvps r ON r.id=g.rsvp_id WHERE g.event_id=? ORDER BY g.id DESC`, e.id);
    res.json(rows.map((g) => ({ ...g, status: g.attending === 1 ? 'yes' : g.attending === 0 ? 'no' : g.opened_at ? 'opened' : 'sent' })));
  }));
  H.post('/events/:id/guests', wrap(async (req, res) => {
    const e = await ownEvent(req, req.params.id);
    const list = (Array.isArray(req.body.guests) ? req.body.guests : []).map((g) => ({
      name: String(g.name || '').trim().slice(0, 60), phone: g.phone ? normPhone(g.phone) : null, seats: Math.max(1, Math.min(20, Number(g.seats) || 1)),
    })).filter((g) => g.name);
    if (!list.length) throw bad('اكتب اسم واحد على الأقل');
    const have = (await db.one('SELECT COUNT(*) AS c FROM az_guests WHERE event_id=?', e.id)).c;
    const { freeGuests, maxGuests } = await cfg();
    const cap = e.paid ? maxGuests : freeGuests;
    if (have + list.length > cap) throw bad(e.paid ? `الحد ${maxGuests} مدعو للدعوة الوحدة` : `النسخة المجانية لحد ${freeGuests} مدعو — فعّل الدعوة للقائمة الكاملة`, 402);
    await db.tx(async (t) => {
      for (const g of list) await t.run('INSERT INTO az_guests(event_id,name,phone,seats,token) VALUES(?,?,?,?,?)', e.id, g.name, g.phone, g.seats, crypto.randomBytes(5).toString('base64url'));
    });
    res.json({ added: list.length });
  }));
  H.delete('/guests/:gid', wrap(async (req, res) => {
    const g = await db.one('SELECT * FROM az_guests WHERE id=?', req.params.gid);
    if (!g) throw bad('غير موجود', 404);
    await ownEvent(req, g.event_id);
    await db.run('DELETE FROM az_guests WHERE id=?', g.id);
    res.json({ ok: true });
  }));

  H.get('/events/:id/rsvps', wrap(async (req, res) => {
    const e = await ownEvent(req, req.params.id);
    res.json(await db.all('SELECT id,name,phone,attending,count,message,created_at FROM az_rsvps WHERE event_id=? ORDER BY id DESC', e.id));
  }));

  H.post('/upload', express.json({ limit: '12mb' }), wrap(async (req, res) => {
    const m = /^data:(image\/(png|jpeg|webp)|audio\/(mpeg|mp3|mp4|aac|ogg|wav|x-m4a|webm|m4a));base64,(.+)$/.exec(req.body.data || '');
    if (!m) throw bad('نوع الملف غير مدعوم — صورة (JPG/PNG) أو صوت (MP3/M4A)');
    const buf = Buffer.from(m[4], 'base64');
    if (buf.length > 8 * 1024 * 1024) throw bad('الملف أكبر من 8 ميغا');
    const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[m[1]] || (/(mp4|m4a|aac)/.test(m[1]) ? 'm4a' : m[1].includes('ogg') ? 'ogg' : m[1].includes('wav') ? 'wav' : m[1].includes('webm') ? 'webm' : 'mp3');
    const url = await saveFile(buf, `${req.user.id}-${crypto.randomBytes(8).toString('hex')}.${ext}`, m[1]);
    res.json({ url });
  }));

  // ───── الدفع ─────
  async function markPaid(payId) {
    const pay = await db.one('SELECT * FROM az_payments WHERE id=?', payId);
    if (!pay || pay.status === 'success') return pay;
    await db.tx(async (t) => {
      await t.run("UPDATE az_payments SET status='success' WHERE id=?", pay.id);
      await t.run('UPDATE az_packages SET paid=1 WHERE id=?', pay.package_id);
    });
    return pay;
  }
  H.post('/packages/:id/checkout', wrap(async (req, res) => {
    const p = await ownPackage(req, req.params.id);
    if (p.paid) throw bad('الباقة مفعّلة مسبقاً');
    const g = gateways[req.body.method];
    if (!g || !g.enabled()) throw bad('طريقة الدفع غير متاحة حالياً');
    const P = (await cfg()).prices;
    const { price: amount } = await packagePrice(p);
    const { id: payId } = await db.run('INSERT INTO az_payments(package_id,amount,method) VALUES(?,?,?)', p.id, amount, req.body.method);
    try {
      const r = await g.create({ amount, orderId: `AZ-${payId}`, description: `Azima ${P[p.type].name}` });
      await db.run('UPDATE az_payments SET external_id=? WHERE id=?', r.externalId, payId);
      const redirectUrl = req.body.method === 'mock' ? `/azima/pay/${payId}` : r.redirectUrl;
      res.json({ paymentId: payId, amount, redirectUrl: redirectUrl.startsWith('/') ? `${baseUrl(req)}${redirectUrl}` : redirectUrl, ...(r.extra || {}) });
    } catch (e) {
      await db.run("UPDATE az_payments SET status='failed' WHERE id=?", payId);
      if (e.status) throw e;
      throw bad('تعذّر الاتصال ببوابة الدفع، جرّب طريقة أخرى', 502);
    }
  }));
  // حالة الدفع (عامة — بالرقم فقط) + تأكيد الدفع التجريبي
  app.get('/api/az/pay/:id', wrap(async (req, res) => {
    let pay = await db.one('SELECT id,status,method,amount,package_id,external_id FROM az_payments WHERE id=?', req.params.id);
    if (!pay) throw bad('غير موجود', 404);
    if (pay.status === 'pending' && pay.method === 'fib' && gateways.fib.enabled()) {
      if ((await gateways.fib.status(pay.external_id).catch(() => null)) === 'PAID') { await markPaid(pay.id); pay.status = 'success'; }
    }
    res.json({ id: pay.id, status: pay.status, method: pay.method, amount: pay.amount });
  }));
  app.post('/api/az/pay/:id/mock', wrap(async (req, res) => {
    if (!gateways.mock.enabled()) throw bad('غير متاح', 404);
    const pay = await db.one("SELECT * FROM az_payments WHERE id=? AND method='mock'", req.params.id);
    if (!pay) throw bad('غير موجود', 404);
    if (req.body.ok === false) await db.run("UPDATE az_payments SET status='failed' WHERE id=?", pay.id); else await markPaid(pay.id);
    res.json({ ok: true });
  }));

  // ───── لوحة إدارة المنصة (لصاحب المشروع) ─────
  const A = express.Router();
  A.use(async (req, res, next) => {
    try {
      const p = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), JWT_SECRET);
      const u = p.az && (await db.one('SELECT id, role FROM az_users WHERE id=?', p.id));
      if (!u || u.role !== 'admin') return res.status(403).json({ error: 'للمدير فقط' });
      req.user = p; next();
    } catch { res.status(401).json({ error: 'سجّل الدخول من جديد' }); }
  });
  const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
  A.get('/overview', wrap(async (req, res) => {
    const days = Math.max(7, Math.min(90, Number(req.query.days) || 30));
    const since = new Date(Date.now() - (days - 1) * 864e5); since.setUTCHours(0, 0, 0, 0);
    const n = async (sql, ...a) => Number((await db.one(sql, ...a))?.c || 0);
    const [users, packages, paidPkgs, events, rsvps, invited, views, confirmed] = await Promise.all([
      n('SELECT COUNT(*) AS c FROM az_users'), n('SELECT COUNT(*) AS c FROM az_packages'), n('SELECT COUNT(*) AS c FROM az_packages WHERE paid=1'),
      n('SELECT COUNT(*) AS c FROM az_events'), n('SELECT COUNT(*) AS c FROM az_rsvps'), n('SELECT COUNT(*) AS c FROM az_guests'),
      n('SELECT COALESCE(SUM(views),0) AS c FROM az_events'), n('SELECT COALESCE(SUM(count),0) AS c FROM az_rsvps WHERE attending=1'),
    ]);
    const pays = await db.all("SELECT p.id, p.amount, p.method, p.created_at, p.note, k.type, k.title, u.name AS owner FROM az_payments p JOIN az_packages k ON k.id=p.package_id JOIN az_users u ON u.id=k.owner_id WHERE p.status='success' ORDER BY p.id DESC");
    const month = new Date().toISOString().slice(0, 7), today = dayKey(Date.now());
    const revenue = { total: 0, month: 0, today: 0, byType: {}, byMethod: {} };
    for (const p of pays) {
      const d = dayKey(p.created_at);
      revenue.total += p.amount; if (d.startsWith(month)) revenue.month += p.amount; if (d === today) revenue.today += p.amount;
      revenue.byType[p.type] = (revenue.byType[p.type] || 0) + p.amount; revenue.byMethod[p.method] = (revenue.byMethod[p.method] || 0) + p.amount;
    }
    // سلسلة يومية
    const series = [];
    for (let i = 0; i < days; i++) series.push({ day: dayKey(since.getTime() + i * 864e5), revenue: 0, signups: 0, invitations: 0, rsvps: 0 });
    const idx = Object.fromEntries(series.map((x, i) => [x.day, i]));
    const bump = (rows, key, val = () => 1) => rows.forEach((r) => { const i = idx[dayKey(r.created_at)]; if (i !== undefined) series[i][key] += val(r); });
    bump(pays, 'revenue', (r) => r.amount);
    bump(await db.all('SELECT created_at FROM az_users'), 'signups');
    bump(await db.all('SELECT created_at FROM az_packages'), 'invitations');
    bump(await db.all('SELECT created_at FROM az_rsvps'), 'rsvps');
    const withPkg = await n('SELECT COUNT(DISTINCT owner_id) AS c FROM az_packages');
    const withPaid = await n('SELECT COUNT(DISTINCT owner_id) AS c FROM az_packages WHERE paid=1');
    const topDesigns = await db.all('SELECT design, COUNT(*) AS c FROM az_events GROUP BY design ORDER BY c DESC LIMIT 8');
    const byKind = await db.all('SELECT kind, COUNT(*) AS c FROM az_events GROUP BY kind ORDER BY c DESC');
    const byLang = await db.all('SELECT lang, COUNT(*) AS c FROM az_events GROUP BY lang ORDER BY c DESC');
    res.json({
      totals: { users, packages, paidPkgs, events, rsvps, invited, views, confirmed }, revenue, series,
      funnel: [{ k: 'سجّلوا', v: users }, { k: 'سوّوا دعوة', v: withPkg }, { k: 'دفعوا', v: withPaid }],
      topDesigns, byKind, byLang, recentPayments: pays.slice(0, 12), settings: await cfg(),
    });
  }));
  A.get('/users', wrap(async (req, res) => {
    const q = `%${String(req.query.q || '').trim()}%`;
    res.json(await db.all(`SELECT u.id, u.name, u.phone, u.email, u.role, u.comp, u.created_at,
      (SELECT COUNT(*) FROM az_packages k WHERE k.owner_id=u.id) AS packages,
      (SELECT COUNT(*) FROM az_packages k WHERE k.owner_id=u.id AND k.paid=1) AS paid,
      (SELECT COALESCE(SUM(p.amount),0) FROM az_payments p JOIN az_packages k ON k.id=p.package_id WHERE k.owner_id=u.id AND p.status='success') AS spent
      FROM az_users u WHERE u.name LIKE ? OR u.phone LIKE ? OR u.email LIKE ? ORDER BY u.id DESC LIMIT 200`, q, q, q));
  }));
  A.get('/packages', wrap(async (req, res) => {
    const q = `%${String(req.query.q || '').trim()}%`;
    const st = req.query.status === 'paid' ? ' AND k.paid=1' : req.query.status === 'unpaid' ? ' AND k.paid=0' : '';
    const rows = await db.all(`SELECT k.*, u.name AS owner, u.phone AS owner_phone,
      (SELECT COUNT(*) FROM az_events e WHERE e.package_id=k.id) AS events,
      (SELECT COALESCE(SUM(r.count),0) FROM az_rsvps r JOIN az_events e ON e.id=r.event_id WHERE e.package_id=k.id AND r.attending=1) AS guests,
      (SELECT e.slug FROM az_events e WHERE e.package_id=k.id ORDER BY e.id DESC LIMIT 1) AS slug,
      (SELECT e.design FROM az_events e WHERE e.package_id=k.id ORDER BY e.id DESC LIMIT 1) AS design
      FROM az_packages k JOIN az_users u ON u.id=k.owner_id WHERE (k.title LIKE ? OR u.name LIKE ? OR u.phone LIKE ?)${st} ORDER BY k.id DESC LIMIT 300`, q, q, q);
    const P = (await cfg()).prices;
    res.json(rows.map((r) => ({ ...r, price: P[r.type]?.price })));
  }));
  // تفعيل يدوي (دفع نقدي عند وكيل/مندوب) أو إلغاء التفعيل
  A.post('/packages/:id/activate', wrap(async (req, res) => {
    const k = await db.one('SELECT * FROM az_packages WHERE id=?', req.params.id);
    if (!k) throw bad('غير موجود', 404);
    const paid = req.body.paid === false ? 0 : 1;
    const def = (await packagePrice(k)).price;
    await db.tx(async (t) => {
      await t.run('UPDATE az_packages SET paid=? WHERE id=?', paid, k.id);
      if (paid && !k.paid) {
        const amount = Number(req.body.amount) >= 0 && req.body.amount !== undefined ? Number(req.body.amount) : def;
        await t.run("INSERT INTO az_payments(package_id,amount,method,status,note) VALUES(?,?,'manual','success',?)", k.id, amount, String(req.body.note || 'تفعيل يدوي من الإدارة').slice(0, 200));
      }
    });
    res.json({ ok: true, paid });
  }));
  A.put('/settings', wrap(async (req, res) => {
    const b = req.body || {};
    const put = (k, v) => db.one('SELECT key FROM az_settings WHERE key=?', k).then((row) => (row ? db.run('UPDATE az_settings SET value=? WHERE key=?', JSON.stringify(v), k) : db.run('INSERT INTO az_settings(key,value) VALUES(?,?)', k, JSON.stringify(v))));
    if (b.prices) {
      const pr = {};
      for (const t of ['single', 'bundle', 'business']) { const v = Math.round(Number(b.prices[t]?.price ?? b.prices[t])); if (v >= 250 && v <= 10000000) pr[t] = { price: v }; }
      if (b.prices.bundle?.was) pr.bundle = { ...(pr.bundle || {}), was: Math.round(Number(b.prices.bundle.was)) };
      await put('prices', pr);
    }
    for (const k of ['freeRsvpLimit', 'freeGuests', 'maxGuests']) if (Number(b[k]) > 0) await put(k, Math.round(Number(b[k])));
    if (b.luxExtra !== undefined && Number(b.luxExtra) >= 0 && Number(b.luxExtra) <= 10000000) await put('luxExtra', Math.round(Number(b.luxExtra)));
    cache.v = null;
    res.json(await cfg());
  }));
  A.post('/users/:id/role', wrap(async (req, res) => {
    if (Number(req.params.id) === req.user.id) throw bad('ما تگدر تغيّر دورك بنفسك');
    await db.run('UPDATE az_users SET role=? WHERE id=?', req.body.role === 'admin' ? 'admin' : 'host', req.params.id);
    res.json({ ok: true });
  }));
  A.post('/users/:id/comp', wrap(async (req, res) => {
    const comp = req.body.comp ? 1 : 0;
    await db.run('UPDATE az_users SET comp=? WHERE id=?', comp, req.params.id);
    if (comp) await db.run('UPDATE az_packages SET paid=1 WHERE owner_id=?', req.params.id);
    res.json({ ok: true, comp });
  }));
  app.use('/api/az/admin', A);

  app.use('/api/az', H);

  // تُستدعى من مسارات زين كاش/FIB العامة إذا رقم الطلب يبدأ بـ AZ-
  return {
    async handleGatewayResult(orderId, ok) {
      const id = Number(String(orderId).replace('AZ-', ''));
      if (ok) await markPaid(id); else await db.run("UPDATE az_payments SET status='failed' WHERE id=? AND status='pending'", id);
      return `/azima/pay/${id}`;
    },
    async fibCheck(orderId) {
      const id = Number(String(orderId).replace('AZ-', ''));
      const pay = await db.one('SELECT * FROM az_payments WHERE id=?', id);
      if (pay?.external_id && (await gateways.fib.status(pay.external_id)) === 'PAID') await markPaid(id);
    },
    db, PRICES,
  };
};
