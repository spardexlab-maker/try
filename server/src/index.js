// وصل | Wasl — خادم المنصة
require('./env');
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const path = require('path');
const crypto = require('crypto');
const { db, hashPassword, verifyPassword, invoiceCode, tx } = require('./db');
const { gateways, available, platformFee } = require('./payments');
const { PLANS, KINDS, GOVERNORATES, CLINIC_PLANS } = require('./constants');

const app = express();
const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me';
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.error('JWT_SECRET is required in production'); process.exit(1);
}

app.use(cors());
const jsonSmall = express.json({ limit: '1mb' });
app.use((req, res, next) => (req.path === '/api/az/upload' ? next() : jsonSmall(req, res, next)));
app.use(express.urlencoded({ extended: false }));

// ───────── helpers ─────────
const one = (sql, ...a) => db.prepare(sql).get(...a);
const all = (sql, ...a) => db.prepare(sql).all(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);
const currentPeriod = () => new Date().toISOString().slice(0, 7);
const normPhone = (p = '') => {
  let d = String(p).replace(/\D/g, '');
  if (d.startsWith('00964')) d = d.slice(5);
  else if (d.startsWith('964')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return d.length === 10 && d.startsWith('7') ? '964' + d : null;
};
const sign = (u) => jwt.sign({ id: u.id, role: u.role, provider_id: u.provider_id, clinic_id: u.clinic_id }, JWT_SECRET, { expiresIn: '30d' });
const baseUrl = (req) => process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
const wrap = (fn) => (req, res) => {
  try {
    const r = fn(req, res);
    if (r && r.then) r.catch((e) => fail(res, e));
  } catch (e) { fail(res, e); }
};
function fail(res, e) {
  const status = e.status || 500;
  if (status === 500) console.error(e);
  res.status(status).json({ error: e.status ? e.message : 'خطأ في الخادم' });
}
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });

function auth(...roles) {
  return (req, res, next) => {
    const h = req.headers.authorization || '';
    try {
      const p = jwt.verify(h.replace('Bearer ', ''), JWT_SECRET);
      if (roles.length && !roles.includes(p.role)) return res.status(403).json({ error: 'غير مصرح' });
      req.user = p;
      next();
    } catch { res.status(401).json({ error: 'سجّل الدخول من جديد' }); }
  };
}
const providerOf = (req) => {
  const p = one('SELECT * FROM providers WHERE id = ?', req.user.provider_id);
  if (!p) throw bad('لا يوجد مزود مرتبط', 404);
  return p;
};
function planLimit(p) {
  const plan = PLANS[p.plan] || PLANS.trial;
  if (p.plan_until && new Date(p.plan_until) < new Date() && p.plan !== 'free') return PLANS.expired;
  return plan;
}
function priceFor(sub, provider) {
  return sub.custom_price ?? Math.round(sub.units * provider.unit_price);
}
function applyPayment(paymentId) {
  // يُستدعى عند نجاح الدفع — يحدّث الفاتورة أو خطة المزود
  return tx(() => {
    const pay = one('SELECT * FROM payments WHERE id = ?', paymentId);
    if (!pay || pay.status === 'success') return pay;
    run("UPDATE payments SET status='success' WHERE id=?", paymentId);
    if (pay.purpose === 'invoice') {
      const inv = one('SELECT * FROM invoices WHERE id=?', pay.invoice_id);
      const paid = Math.min(inv.amount, inv.paid + pay.amount);
      run('UPDATE invoices SET paid=?, status=? WHERE id=?', paid, paid >= inv.amount ? 'paid' : 'partial', inv.id);
    } else if (pay.purpose === 'clinic_plan') {
      const { plan, months } = JSON.parse(pay.meta);
      const c = one('SELECT * FROM clinics WHERE id=?', pay.clinic_id);
      const base = c.plan_until && new Date(c.plan_until) > new Date() && c.plan === plan ? new Date(c.plan_until) : new Date();
      base.setMonth(base.getMonth() + months);
      run('UPDATE clinics SET plan=?, plan_until=? WHERE id=?', plan, base.toISOString(), c.id);
    } else if (pay.purpose === 'plan') {
      const { plan, months } = JSON.parse(pay.meta);
      const p = one('SELECT * FROM providers WHERE id=?', pay.provider_id);
      const base = p.plan_until && new Date(p.plan_until) > new Date() && p.plan === plan ? new Date(p.plan_until) : new Date();
      base.setMonth(base.getMonth() + months);
      run('UPDATE providers SET plan=?, plan_until=? WHERE id=?', plan, base.toISOString(), p.id);
    }
    return pay;
  });
}

// ───────── meta ─────────
app.get('/api/meta', (req, res) => res.json({ plans: PLANS, kinds: KINDS, governorates: GOVERNORATES, gateways: available() }));

// ───────── auth ─────────
app.post('/api/auth/login', wrap((req, res) => {
  const phone = normPhone(req.body.phone);
  const u = phone && one('SELECT * FROM users WHERE phone=?', phone);
  if (!u || !verifyPassword(req.body.password || '', u.password_hash)) throw bad('رقم الهاتف أو كلمة المرور غير صحيحة', 401);
  res.json({ token: sign(u), user: { id: u.id, name: u.name, role: u.role, phone: u.phone } });
}));

app.post('/api/auth/register-provider', wrap((req, res) => {
  const { name, password, providerName, kind, governorate, area, unit_price, unit_label } = req.body;
  const phone = normPhone(req.body.phone);
  if (!phone) throw bad('رقم هاتف عراقي غير صالح (07XXXXXXXXX)');
  if (!name || !providerName || !password || password.length < 6) throw bad('أكمل الحقول — كلمة المرور 6 أحرف على الأقل');
  if (!KINDS[kind]) throw bad('نوع الخدمة غير معروف');
  if (one('SELECT id FROM users WHERE phone=?', phone)) throw bad('الرقم مسجل مسبقاً');
  const trialUntil = new Date(Date.now() + 30 * 864e5).toISOString();
  const u = tx(() => {
    const uid = run("INSERT INTO users(phone,name,role,password_hash) VALUES(?,?,'provider',?)", phone, name, hashPassword(password)).lastInsertRowid;
    const pid = run('INSERT INTO providers(owner_id,name,kind,governorate,area,unit_label,unit_price,plan,plan_until) VALUES(?,?,?,?,?,?,?,?,?)',
      uid, providerName, kind, governorate || 'بغداد', area || '', unit_label || KINDS[kind].unit, Number(unit_price) || 0, 'trial', trialUntil).lastInsertRowid;
    run('UPDATE users SET provider_id=? WHERE id=?', pid, uid);
    return one('SELECT * FROM users WHERE id=?', uid);
  });
  res.json({ token: sign(u), user: { id: u.id, name: u.name, role: u.role, phone: u.phone } });
}));

// OTP للمشتركين — في الإنتاج يُرسل عبر واتساب/SMS (راجع docs/LAUNCH.md)
app.post('/api/auth/otp/request', wrap(async (req, res) => {
  const phone = normPhone(req.body.phone);
  if (!phone) throw bad('رقم هاتف غير صالح');
  const code = String(crypto.randomInt(100000, 999999));
  run('INSERT OR REPLACE INTO otps(phone,code,expires_at,tries) VALUES(?,?,?,0)', phone, code, Date.now() + 5 * 60e3);
  const { sendOtp } = require('./notify');
  const sent = await sendOtp(phone, code);
  res.json({ ok: true, devCode: sent ? undefined : code });
}));
app.post('/api/auth/otp/verify', wrap((req, res) => {
  const phone = normPhone(req.body.phone);
  const o = phone && one('SELECT * FROM otps WHERE phone=?', phone);
  if (!o || o.expires_at < Date.now() || o.tries >= 5) throw bad('الرمز منتهي — اطلب رمزاً جديداً', 401);
  if (o.code !== String(req.body.code)) { run('UPDATE otps SET tries=tries+1 WHERE phone=?', phone); throw bad('الرمز غير صحيح', 401); }
  run('DELETE FROM otps WHERE phone=?', phone);
  let u = one('SELECT * FROM users WHERE phone=?', phone);
  if (!u) {
    const sub = one('SELECT name FROM subscribers WHERE phone=? LIMIT 1', phone);
    const id = run("INSERT INTO users(phone,name,role) VALUES(?,?,'subscriber')", phone, req.body.name || sub?.name || 'مشترك').lastInsertRowid;
    u = one('SELECT * FROM users WHERE id=?', id);
  }
  run('UPDATE subscribers SET user_id=? WHERE phone=? AND user_id IS NULL', u.id, phone);
  res.json({ token: sign(u), user: { id: u.id, name: u.name, role: u.role, phone: u.phone } });
}));

// ───────── provider ─────────
const P = express.Router();
P.use(auth('provider', 'collector'));
const ownerOnly = (req, res, next) => (req.user.role === 'provider' ? next() : res.status(403).json({ error: 'للمالك فقط' }));

P.get('/me', wrap((req, res) => {
  const p = providerOf(req);
  res.json({ provider: p, plan: planLimit(p), role: req.user.role, gateways: available() });
}));

P.get('/summary', wrap((req, res) => {
  const p = providerOf(req);
  const period = req.query.period || currentPeriod();
  const subs = one('SELECT COUNT(*) c, COALESCE(SUM(units),0) u FROM subscribers WHERE provider_id=? AND active=1', p.id);
  const inv = one('SELECT COUNT(*) c, COALESCE(SUM(amount),0) billed, COALESCE(SUM(paid),0) collected FROM invoices WHERE provider_id=? AND period=?', p.id, period);
  const exp = one("SELECT COALESCE(SUM(amount),0) s FROM expenses WHERE provider_id=? AND substr(date,1,7)=?", p.id, period);
  const debt = one("SELECT COALESCE(SUM(amount-paid),0) s FROM invoices WHERE provider_id=? AND status!='paid'", p.id);
  const methods = all("SELECT method, SUM(amount) s FROM payments WHERE provider_id=? AND purpose='invoice' AND status='success' AND substr(created_at,1,7)=? GROUP BY method", p.id, period);
  const history = all(`SELECT period, SUM(amount) billed, SUM(paid) collected FROM invoices WHERE provider_id=? GROUP BY period ORDER BY period DESC LIMIT 6`, p.id).reverse();
  const expHist = all(`SELECT substr(date,1,7) period, SUM(amount) s FROM expenses WHERE provider_id=? GROUP BY 1`, p.id);
  history.forEach((h) => { h.expenses = expHist.find((e) => e.period === h.period)?.s || 0; });
  const openReports = one("SELECT COUNT(*) c FROM reports WHERE provider_id=? AND status='open'", p.id).c;
  res.json({
    period, subscribers: subs.c, units: subs.u, invoices: inv.c, billed: inv.billed, collected: inv.collected,
    expenses: exp.s, profit: inv.collected - exp.s, totalDebt: debt.s,
    rate: inv.billed ? Math.round((inv.collected / inv.billed) * 100) : 0, methods, history, openReports,
  });
}));

P.get('/subscribers', wrap((req, res) => {
  const p = providerOf(req);
  const q = `%${req.query.q || ''}%`;
  res.json(all(`SELECT s.*, COALESCE((SELECT SUM(amount-paid) FROM invoices i WHERE i.subscriber_id=s.id AND i.status!='paid'),0) debt
    FROM subscribers s WHERE provider_id=? AND (name LIKE ? OR phone LIKE ? OR address LIKE ?) ORDER BY s.id DESC`, p.id, q, q, q));
}));
P.post('/subscribers', ownerOnly, wrap((req, res) => {
  const p = providerOf(req);
  const plan = planLimit(p);
  const count = one('SELECT COUNT(*) c FROM subscribers WHERE provider_id=?', p.id).c;
  if (count >= plan.maxSubscribers) throw bad(`وصلت حد خطتك (${plan.maxSubscribers} مشترك) — رقِّ الخطة`, 402);
  const { name, address, units, custom_price, line } = req.body;
  if (!name) throw bad('اسم المشترك مطلوب');
  const phone = req.body.phone ? normPhone(req.body.phone) : null;
  if (req.body.phone && !phone) throw bad('رقم هاتف غير صالح');
  const linked = phone && one("SELECT id FROM users WHERE phone=? AND role='subscriber'", phone);
  const id = run('INSERT INTO subscribers(provider_id,name,phone,address,units,custom_price,line,user_id) VALUES(?,?,?,?,?,?,?,?)',
    p.id, name, phone, address || '', Number(units) || 1, custom_price ? Number(custom_price) : null, line || 'عادي', linked?.id || null).lastInsertRowid;
  res.json(one('SELECT * FROM subscribers WHERE id=?', id));
}));
P.put('/subscribers/:id', ownerOnly, wrap((req, res) => {
  const p = providerOf(req);
  const s = one('SELECT * FROM subscribers WHERE id=? AND provider_id=?', req.params.id, p.id);
  if (!s) throw bad('غير موجود', 404);
  const b = { ...s, ...req.body };
  const phone = b.phone ? normPhone(b.phone) : null;
  run('UPDATE subscribers SET name=?,phone=?,address=?,units=?,custom_price=?,line=?,active=? WHERE id=?',
    b.name, phone, b.address, Number(b.units) || 1, b.custom_price ? Number(b.custom_price) : null, b.line, b.active ? 1 : 0, s.id);
  res.json(one('SELECT * FROM subscribers WHERE id=?', s.id));
}));
P.delete('/subscribers/:id', ownerOnly, wrap((req, res) => {
  const p = providerOf(req);
  run('DELETE FROM subscribers WHERE id=? AND provider_id=?', req.params.id, p.id);
  res.json({ ok: true });
}));

P.post('/invoices/generate', ownerOnly, wrap((req, res) => {
  const p = providerOf(req);
  if (planLimit(p).expired) throw bad('اشتراكك منتهي — جدّد الخطة لإصدار فواتير', 402);
  const period = req.body.period || currentPeriod();
  if (!/^\d{4}-\d{2}$/.test(period)) throw bad('الفترة يجب أن تكون YYYY-MM');
  if (req.body.unit_price) run('UPDATE providers SET unit_price=? WHERE id=?', Number(req.body.unit_price), p.id);
  const prov = one('SELECT * FROM providers WHERE id=?', p.id);
  const subs = all('SELECT * FROM subscribers WHERE provider_id=? AND active=1', p.id);
  const created = tx(() => {
    let n = 0;
    const ins = db.prepare('INSERT OR IGNORE INTO invoices(provider_id,subscriber_id,period,amount,code) VALUES(?,?,?,?,?)');
    for (const s of subs) n += Number(ins.run(p.id, s.id, period, priceFor(s, prov), invoiceCode()).changes);
    return n;
  });
  res.json({ created, period });
}));
P.get('/invoices', wrap((req, res) => {
  const p = providerOf(req);
  const period = req.query.period || currentPeriod();
  const status = req.query.status;
  res.json(all(`SELECT i.*, s.name, s.phone, s.address, s.units FROM invoices i JOIN subscribers s ON s.id=i.subscriber_id
    WHERE i.provider_id=? AND i.period=? ${status ? "AND i.status IN ('unpaid','partial')" : ''} ORDER BY i.status DESC, s.address, s.name`, p.id, period));
}));
// تسجيل دفع نقدي (المالك أو الجابي)
P.post('/invoices/:id/cash', wrap((req, res) => {
  const p = providerOf(req);
  const inv = one('SELECT * FROM invoices WHERE id=? AND provider_id=?', req.params.id, p.id);
  if (!inv) throw bad('الفاتورة غير موجودة', 404);
  const amount = Math.min(Number(req.body.amount) || inv.amount - inv.paid, inv.amount - inv.paid);
  if (amount <= 0) throw bad('الفاتورة مدفوعة');
  const pid = run("INSERT INTO payments(invoice_id,provider_id,amount,method,status,collector_id) VALUES(?,?,?,'cash','pending',?)", inv.id, p.id, amount, req.user.id).lastInsertRowid;
  applyPayment(pid);
  res.json(one('SELECT * FROM invoices WHERE id=?', inv.id));
}));
// تذكيرات واتساب — روابط wa.me جاهزة (بدون أي API مدفوع)
P.get('/reminders', wrap((req, res) => {
  const p = providerOf(req);
  const base = baseUrl(req);
  const rows = all(`SELECT i.*, s.name, s.phone FROM invoices i JOIN subscribers s ON s.id=i.subscriber_id
    WHERE i.provider_id=? AND i.status!='paid' AND s.phone IS NOT NULL`, p.id);
  res.json(rows.map((r) => {
    const text = `هلا ${r.name} 🌟\nتذكير من ${p.name}: مبلغ اشتراك شهر ${r.period} هو ${(r.amount - r.paid).toLocaleString('en')} دينار.\nتگدر تدفع من هنا بزين كاش أو FIB 👇\n${base}/i/${r.code}\nشكراً لك 🙏`;
    return { id: r.id, name: r.name, amount: r.amount - r.paid, link: `https://wa.me/${r.phone}?text=${encodeURIComponent(text)}` };
  }));
}));

P.get('/expenses', wrap((req, res) => res.json(all('SELECT * FROM expenses WHERE provider_id=? ORDER BY date DESC, id DESC LIMIT 200', providerOf(req).id))));
P.post('/expenses', ownerOnly, wrap((req, res) => {
  const p = providerOf(req);
  const { category, amount, note, date } = req.body;
  if (!category || !(Number(amount) > 0)) throw bad('الفئة والمبلغ مطلوبان');
  const id = run('INSERT INTO expenses(provider_id,category,amount,note,date) VALUES(?,?,?,?,?)', p.id, category, Number(amount), note || '', date || new Date().toISOString().slice(0, 10)).lastInsertRowid;
  res.json(one('SELECT * FROM expenses WHERE id=?', id));
}));
P.delete('/expenses/:id', ownerOnly, wrap((req, res) => { run('DELETE FROM expenses WHERE id=? AND provider_id=?', req.params.id, providerOf(req).id); res.json({ ok: true }); }));

P.get('/announcements', wrap((req, res) => res.json(all('SELECT * FROM announcements WHERE provider_id=? ORDER BY id DESC LIMIT 50', providerOf(req).id))));
P.post('/announcements', ownerOnly, wrap((req, res) => {
  const p = providerOf(req);
  if (!req.body.title) throw bad('العنوان مطلوب');
  const id = run('INSERT INTO announcements(provider_id,title,body) VALUES(?,?,?)', p.id, req.body.title, req.body.body || '').lastInsertRowid;
  res.json(one('SELECT * FROM announcements WHERE id=?', id));
}));

P.get('/reports', wrap((req, res) => res.json(all(`SELECT r.*, s.name, s.address, s.phone FROM reports r JOIN subscribers s ON s.id=r.subscriber_id WHERE r.provider_id=? ORDER BY r.status='open' DESC, r.id DESC LIMIT 100`, providerOf(req).id))));
P.put('/reports/:id', wrap((req, res) => { run("UPDATE reports SET status=? WHERE id=? AND provider_id=?", req.body.status === 'open' ? 'open' : 'done', req.params.id, providerOf(req).id); res.json({ ok: true }); }));

P.get('/collectors', ownerOnly, wrap((req, res) => {
  const p = providerOf(req);
  res.json(all(`SELECT u.id,u.name,u.phone, COALESCE((SELECT SUM(amount) FROM payments WHERE collector_id=u.id AND status='success' AND substr(created_at,1,7)=?),0) collected
    FROM users u WHERE role='collector' AND provider_id=?`, currentPeriod(), p.id));
}));
P.post('/collectors', ownerOnly, wrap((req, res) => {
  const p = providerOf(req);
  if (!planLimit(p).collectors) throw bad('الجباة متاحون في خطة "احترافي" فما فوق', 402);
  const phone = normPhone(req.body.phone);
  if (!phone || !req.body.name || (req.body.password || '').length < 6) throw bad('الاسم والرقم وكلمة مرور (6+) مطلوبة');
  if (one('SELECT id FROM users WHERE phone=?', phone)) throw bad('الرقم مستخدم');
  const id = run("INSERT INTO users(phone,name,role,password_hash,provider_id) VALUES(?,?,'collector',?,?)", phone, req.body.name, hashPassword(req.body.password), p.id).lastInsertRowid;
  res.json({ id, name: req.body.name, phone });
}));
P.delete('/collectors/:id', ownerOnly, wrap((req, res) => { run("DELETE FROM users WHERE id=? AND role='collector' AND provider_id=?", req.params.id, providerOf(req).id); res.json({ ok: true }); }));

P.put('/settings', ownerOnly, wrap((req, res) => {
  const p = providerOf(req);
  const b = { ...p, ...req.body };
  run('UPDATE providers SET name=?, area=?, governorate=?, unit_label=?, unit_price=?, zaincash_msisdn=? WHERE id=?',
    b.name, b.area, b.governorate, b.unit_label, Number(b.unit_price) || 0, b.zaincash_msisdn || null, p.id);
  res.json(one('SELECT * FROM providers WHERE id=?', p.id));
}));

// دفع اشتراك المنصة (هذا هو دخلك الأساسي)
P.post('/plan/checkout', ownerOnly, wrap(async (req, res) => {
  const p = providerOf(req);
  const plan = PLANS[req.body.plan];
  const months = [1, 3, 12].includes(Number(req.body.months)) ? Number(req.body.months) : 1;
  if (!plan || !plan.price) throw bad('خطة غير صالحة');
  const discount = months === 12 ? 0.8 : months === 3 ? 0.9 : 1;
  const amount = Math.round((plan.price * months * discount) / 250) * 250;
  const out = await startPayment({ purpose: 'plan', providerId: p.id, amount, method: req.body.method, meta: { plan: req.body.plan, months }, description: `Wasl ${plan.name}` });
  res.json(out);
}));

app.use('/api/p', P);

// ───────── payments core ─────────
async function startPayment({ purpose, providerId = null, clinicId = null, invoiceId = null, amount, method, meta, description }) {
  const g = gateways[method];
  if (!g || !g.enabled()) throw bad('طريقة الدفع غير متاحة حالياً');
  const fee = purpose === 'invoice' ? platformFee(amount) : 0;
  const pid = run('INSERT INTO payments(invoice_id,provider_id,clinic_id,purpose,meta,amount,fee,method) VALUES(?,?,?,?,?,?,?,?)',
    invoiceId, providerId, clinicId, purpose, meta ? JSON.stringify(meta) : null, amount, fee, method).lastInsertRowid;
  try {
    // المشترك يدفع المبلغ + عمولة صغيرة (شفافة)، والمزود يستلم المبلغ كاملاً
    const r = await g.create({ amount: amount + fee, orderId: pid, description });
    run('UPDATE payments SET external_id=? WHERE id=?', r.externalId, pid);
    return { paymentId: pid, amount, fee, total: amount + fee, redirectUrl: r.redirectUrl, ...r.extra };
  } catch (e) {
    run("UPDATE payments SET status='failed' WHERE id=?", pid);
    console.error(e);
    throw bad('تعذّر الاتصال ببوابة الدفع، جرّب طريقة أخرى', 502);
  }
}

app.get('/api/pay/zaincash/return', wrap(async (req, res) => {
  const r = gateways.zaincash.verifyReturn(req.query.token);
  if (String(r.orderId).startsWith('AZ-')) return res.redirect(await azima.handleGatewayResult(r.orderId, r.ok));
  const pay = one('SELECT * FROM payments WHERE id=?', Number(r.orderId));
  if (pay) { if (r.ok) applyPayment(pay.id); else run("UPDATE payments SET status='failed' WHERE id=? AND status='pending'", pay.id); }
  res.redirect(`/paid/${pay?.id || 0}`);
}));
app.post('/api/pay/fib/callback', wrap(async (req, res) => {
  if (String(req.query.order).startsWith('AZ-')) { await azima.fibCheck(req.query.order); return res.json({ ok: true }); }
  const pay = one('SELECT * FROM payments WHERE id=?', Number(req.query.order));
  // لا نثق بجسم الطلب — نتحقق من الحالة مباشرة من FIB
  if (pay && pay.external_id) {
    const st = await gateways.fib.status(pay.external_id);
    if (st === 'PAID') applyPayment(pay.id);
    else if (st === 'DECLINED') run("UPDATE payments SET status='failed' WHERE id=?", pay.id);
  }
  res.json({ ok: true });
}));
app.get('/api/pay/:id/status', wrap(async (req, res) => {
  let pay = one('SELECT id,status,method,amount,fee,purpose,external_id FROM payments WHERE id=?', req.params.id);
  if (!pay) throw bad('غير موجود', 404);
  if (pay.status === 'pending' && pay.method === 'fib' && gateways.fib.enabled()) {
    const st = await gateways.fib.status(pay.external_id).catch(() => null);
    if (st === 'PAID') applyPayment(pay.id);
    pay = one('SELECT id,status,method,amount,fee,purpose FROM payments WHERE id=?', req.params.id);
  }
  delete pay.external_id;
  res.json(pay);
}));
app.post('/api/pay/mock/:id/confirm', wrap((req, res) => {
  if (!gateways.mock.enabled()) throw bad('غير متاح', 404);
  const pay = one("SELECT * FROM payments WHERE id=? AND method='mock'", req.params.id);
  if (!pay) throw bad('غير موجود', 404);
  if (req.body.ok === false) run("UPDATE payments SET status='failed' WHERE id=?", pay.id); else applyPayment(pay.id);
  res.json(one('SELECT id,status FROM payments WHERE id=?', pay.id));
}));

// ───────── public invoice (QR على الوصل الورقي) ─────────
const publicInvoice = (code) => {
  const i = one(`SELECT i.id,i.period,i.amount,i.paid,i.status,i.code, s.name sub_name, s.units, p.name provider_name, p.unit_label, p.kind, p.id provider_id
    FROM invoices i JOIN subscribers s ON s.id=i.subscriber_id JOIN providers p ON p.id=i.provider_id WHERE i.code=?`, String(code).toUpperCase());
  if (!i) throw bad('الوصل غير موجود', 404);
  return i;
};
app.get('/api/public/invoice/:code', wrap((req, res) => res.json({ ...publicInvoice(req.params.code), gateways: available(), fee: platformFee(1) })));
app.post('/api/public/invoice/:code/pay', wrap(async (req, res) => {
  const i = publicInvoice(req.params.code);
  const due = i.amount - i.paid;
  if (due <= 0) throw bad('الوصل مدفوع ✅');
  res.json(await startPayment({ purpose: 'invoice', providerId: i.provider_id, invoiceId: i.id, amount: due, method: req.body.method, description: `${i.provider_name} ${i.period}` }));
}));

// ───────── subscriber app ─────────
const S = express.Router();
S.use(auth('subscriber'));
S.get('/home', wrap((req, res) => {
  const subs = all(`SELECT s.*, p.name provider_name, p.kind, p.unit_label, p.area FROM subscribers s JOIN providers p ON p.id=s.provider_id WHERE s.user_id=?`, req.user.id);
  const ids = subs.map((s) => s.id);
  const pids = [...new Set(subs.map((s) => s.provider_id))];
  const q = (arr) => arr.map(() => '?').join(',') || 'NULL';
  const invoices = ids.length ? all(`SELECT * FROM invoices WHERE subscriber_id IN (${q(ids)}) ORDER BY period DESC LIMIT 60`, ...ids) : [];
  const news = pids.length ? all(`SELECT a.*, p.name provider_name FROM announcements a JOIN providers p ON p.id=a.provider_id WHERE provider_id IN (${q(pids)}) ORDER BY a.id DESC LIMIT 20`, ...pids) : [];
  res.json({ subscriptions: subs, invoices, announcements: news, gateways: available() });
}));
S.post('/reports', wrap((req, res) => {
  const s = one('SELECT * FROM subscribers WHERE id=? AND user_id=?', req.body.subscriber_id, req.user.id);
  if (!s) throw bad('اشتراك غير موجود', 404);
  run('INSERT INTO reports(provider_id,subscriber_id,kind,note) VALUES(?,?,?,?)', s.provider_id, s.id, req.body.kind || 'انقطاع', (req.body.note || '').slice(0, 500));
  res.json({ ok: true });
}));
app.use('/api/s', S);

// ───────── platform admin (أنت) ─────────
const A = express.Router();
A.use(auth('admin'));
A.get('/overview', wrap((req, res) => {
  const providers = all(`SELECT p.*, u.name owner_name, u.phone owner_phone,
    (SELECT COUNT(*) FROM subscribers s WHERE s.provider_id=p.id) subs,
    (SELECT COALESCE(SUM(amount),0) FROM payments x WHERE x.provider_id=p.id AND x.status='success' AND x.purpose='invoice') volume
    FROM providers p JOIN users u ON u.id=p.owner_id ORDER BY p.id DESC`);
  const active = providers.filter((p) => PLANS[p.plan]?.price && new Date(p.plan_until) > new Date());
  const mrr = active.reduce((s, p) => s + PLANS[p.plan].price, 0);
  const month = currentPeriod();
  const planRev = one("SELECT COALESCE(SUM(amount),0) s FROM payments WHERE purpose='plan' AND status='success' AND substr(created_at,1,7)=?", month).s;
  const feeRev = one("SELECT COALESCE(SUM(fee),0) s FROM payments WHERE purpose='invoice' AND status='success' AND method!='cash' AND substr(created_at,1,7)=?", month).s;
  const volume = one("SELECT COALESCE(SUM(amount),0) s FROM payments WHERE purpose='invoice' AND status='success' AND substr(created_at,1,7)=?", month).s;
  const totalSubs = one('SELECT COUNT(*) c FROM subscribers').c;
  const byKind = all('SELECT kind, COUNT(*) c FROM providers GROUP BY kind');
  const byGov = all('SELECT governorate, COUNT(*) c FROM providers GROUP BY governorate ORDER BY c DESC LIMIT 8');
  const clinics = all(`SELECT c.*, u.name owner_name, u.phone owner_phone, (SELECT COUNT(*) FROM tickets t WHERE t.clinic_id=c.id) patients FROM clinics c JOIN users u ON u.id=c.owner_id ORDER BY c.id DESC`);
  const clinicMrr = clinics.filter((c) => CLINIC_PLANS[c.plan]?.price && new Date(c.plan_until) > new Date()).reduce((s, c) => s + CLINIC_PLANS[c.plan].price, 0);
  const clinicPlanRev = one("SELECT COALESCE(SUM(amount),0) s FROM payments WHERE purpose='clinic_plan' AND status='success' AND substr(created_at,1,7)=?", month).s;
  res.json({ providers, clinics, mrr, clinicMrr, planRev: planRev + clinicPlanRev, feeRev, volume, totalSubs, byKind, byGov, goal: 5_000_000, gateways: available() });
}));
A.put('/clinics/:id', wrap((req, res) => {
  const { plan, days } = req.body;
  if (!CLINIC_PLANS[plan]) throw bad('خطة غير صالحة');
  run('UPDATE clinics SET plan=?, plan_until=? WHERE id=?', plan, new Date(Date.now() + (Number(days) || 30) * 864e5).toISOString(), req.params.id);
  res.json({ ok: true });
}));
A.put('/providers/:id', wrap((req, res) => {
  const { plan, days } = req.body;
  if (!PLANS[plan]) throw bad('خطة غير صالحة');
  const until = new Date(Date.now() + (Number(days) || 30) * 864e5).toISOString();
  run('UPDATE providers SET plan=?, plan_until=? WHERE id=?', plan, until, req.params.id);
  res.json({ ok: true });
}));
app.use('/api/admin', A);

require('./dawri')(app, { auth, wrap, bad, normPhone, sign, startPayment, baseUrl });
const azima = require('./azima')(app, { wrap, bad, normPhone, baseUrl });

// ───────── static web app (PWA) ─────────
const WEB = path.join(__dirname, '..', '..', 'web', 'dist');
app.use(express.static(WEB, { maxAge: '1h', index: false }));
app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(WEB, 'index.html'), (e) => e && res.status(404).send('Build the web app: cd web && npm run build')));

if (require.main === module) {
  require('./seed').ensureAdmin();
  app.listen(PORT, () => console.log(`وصل Wasl running on http://localhost:${PORT}  gateways: ${available().join(', ')}`));
}
module.exports = app;
