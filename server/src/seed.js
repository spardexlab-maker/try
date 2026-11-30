// إنشاء حساب المدير + بيانات تجريبية واقعية
require('./env');
const { db, hashPassword, invoiceCode, tx } = require('./db');

function ensureAdmin() {
  const phone = process.env.ADMIN_PHONE || '9647700000000';
  if (!db.prepare('SELECT id FROM users WHERE phone=?').get(phone)) {
    const pw = process.env.ADMIN_PASSWORD || 'admin123';
    db.prepare("INSERT INTO users(phone,name,role,password_hash) VALUES(?,?,'admin',?)").run(phone, 'مدير المنصة', hashPassword(pw));
    console.log(`Admin created: ${phone} / ${process.env.ADMIN_PASSWORD ? '(from env)' : pw}`);
  }
}

function demo() {
  ensureAdmin();
  if (db.prepare("SELECT id FROM users WHERE phone='9647811111111'").get()) return console.log('Demo already seeded');
  const names = ['أبو حيدر','أم زينب','حسين علي','مصطفى كريم','علي جبار','أبو مريم','سجاد حسن','كرار محمد','أم علي','عباس فاضل','محمد قاسم','أبو سجى','زهراء عادل','حيدر سلمان','أحمد ناصر','أبو كرار','نور الهدى','ياسر عبد','أم حسين','منتظر رعد','رسول هادي','أبو فاطمة','عمار ستار','ضياء جاسم','أبو تبارك','حسن مهدي','أم مصطفى','باقر صلاح','أبو رقية','علاء حميد'];
  tx(() => {
    const uid = db.prepare("INSERT INTO users(phone,name,role,password_hash) VALUES('9647811111111','أبو علي','provider',?)").run(hashPassword('123456')).lastInsertRowid;
    const until = new Date(Date.now() + 25 * 864e5).toISOString();
    const pid = db.prepare("INSERT INTO providers(owner_id,name,kind,governorate,area,unit_label,unit_price,plan,plan_until) VALUES(?,?,?,?,?,?,?,?,?)")
      .run(uid, 'مولدة الزهراء', 'generator', 'بغداد', 'الكرادة — محلة 903', 'أمبير', 12000, 'pro', until).lastInsertRowid;
    db.prepare('UPDATE users SET provider_id=? WHERE id=?').run(pid, uid);
    db.prepare("INSERT INTO users(phone,name,role,password_hash,provider_id) VALUES('9647822222222','جاسم الجابي','collector',?,?)").run(hashPassword('123456'), pid);
    const subUser = db.prepare("INSERT INTO users(phone,name,role) VALUES('9647833333333','أبو حيدر','subscriber')").run().lastInsertRowid;

    const insS = db.prepare('INSERT INTO subscribers(provider_id,name,phone,address,units,line,user_id) VALUES(?,?,?,?,?,?,?)');
    const subs = names.map((n, i) => {
      const phone = i === 0 ? '9647833333333' : '96478' + String(40000000 + i * 7919).slice(0, 8);
      const units = [5, 10, 3, 6, 8, 4, 15, 5, 2, 10][i % 10];
      const id = insS.run(pid, n, phone, `زقاق ${1 + (i % 6)} — دار ${10 + i}`, units, i % 7 === 0 ? 'ذهبي' : 'عادي', i === 0 ? subUser : null).lastInsertRowid;
      return { id, units };
    });
    const insI = db.prepare('INSERT INTO invoices(provider_id,subscriber_id,period,amount,paid,status,code) VALUES(?,?,?,?,?,?,?)');
    const insP = db.prepare("INSERT INTO payments(invoice_id,provider_id,amount,fee,method,status,created_at) VALUES(?,?,?,?,?,'success',?)");
    const prices = [11000, 11000, 13000, 14000, 12000, 12000];
    const now = new Date();
    for (let m = 5; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 15);
      const period = d.toISOString().slice(0, 7);
      subs.forEach((s, i) => {
        const amount = s.units * prices[5 - m];
        const payRoll = (i * 37 + m * 11) % 100;
        const paidAll = i === 0 && m === 0 ? false : m > 0 ? payRoll < 92 : payRoll < 72;
        const paid = i === 0 && m === 0 ? 0 : paidAll ? amount : payRoll < (m > 0 ? 96 : 80) ? Math.round(amount / 2 / 250) * 250 : 0;
        const st = paid >= amount ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
        const iid = insI.run(pid, s.id, period, amount, paid, st, invoiceCode()).lastInsertRowid;
        if (paid) {
          const method = ['cash', 'cash', 'zaincash', 'cash', 'fib', 'cash', 'zaincash'][(i + m) % 7];
          insP.run(iid, pid, paid, method === 'cash' ? 0 : Math.min(1000, Math.round(paid / 100 / 250) * 250), method, d.toISOString().replace('T', ' ').slice(0, 19));
        }
      });
      const e = db.prepare('INSERT INTO expenses(provider_id,category,amount,note,date) VALUES(?,?,?,?,?)');
      e.run(pid, 'كاز (ديزل)', 1050000 + m * 40000, '5 براميل', `${period}-05`);
      e.run(pid, 'رواتب', 350000, 'مشغل + جابي', `${period}-28`);
      e.run(pid, 'صيانة وزيوت', 90000 + (m % 3) * 40000, '', `${period}-18`);
    }
    db.prepare('INSERT INTO announcements(provider_id,title,body) VALUES(?,?,?)').run(pid, 'جدول التشغيل لهذا الأسبوع', 'التشغيل من 12 الظهر إلى 2 بالليل — الخط الذهبي 24 ساعة. تسعيرة المحافظة 12,000 للأمبير.');
    db.prepare('INSERT INTO announcements(provider_id,title,body) VALUES(?,?,?)').run(pid, 'صيانة يوم الجمعة', 'إطفاء من 8 إلى 10 صباحاً لتبديل الزيت. نعتذر عن الإزعاج 🙏');
    db.prepare("INSERT INTO reports(provider_id,subscriber_id,kind,note) VALUES(?,?,'انقطاع','الخط طافي من ساعة بالزقاق 3')").run(pid, subs[4].id);

    // مزودون آخرون لعرض لوحة المدير
    const more = [['مولدة النور','generator','البصرة','basic'],['أبراج الرافدين نت','internet','النجف','pro'],['خط طلاب الجادرية','school_line','بغداد','basic'],['ماء الكوثر RO','water','كربلاء','trial'],['مولدة الحسين','generator','بابل','business'],['نادي القوة','gym','أربيل','basic']];
    more.forEach(([n, k, g, plan], i) => {
      const u = db.prepare("INSERT INTO users(phone,name,role,password_hash) VALUES(?,?,'provider',?)").run('96479' + String(10000000 + i * 1111111).slice(0, 8), 'مالك ' + (i + 1), hashPassword('123456')).lastInsertRowid;
      const p = db.prepare('INSERT INTO providers(owner_id,name,kind,governorate,plan,plan_until) VALUES(?,?,?,?,?,?)').run(u, n, k, g, plan, until).lastInsertRowid;
      db.prepare('UPDATE users SET provider_id=? WHERE id=?').run(p, u);
      db.prepare("INSERT INTO payments(provider_id,purpose,meta,amount,method,status) VALUES(?,'plan',?,?,?,'success')").run(p, JSON.stringify({ plan, months: 1 }), { basic: 25000, pro: 50000, business: 100000, trial: 0 }[plan], 'zaincash');
    });
  });
  seedClinics();
  console.log('Demo seeded ✔  provider 07811111111/123456 · collector 07822222222/123456 · subscriber 07833333333 (OTP) · doctor 07844444444/123456 · secretary 07855555555/123456 · host 07877777777/123456');
}

function seedClinics() {
  const crypto = require('crypto');
  const day = (off) => new Date(Date.now() + 3 * 3600e3 - off * 864e5).toISOString().slice(0, 10);
  const sql = (d) => d.toISOString().replace('T', ' ').slice(0, 19);
  const until = new Date(Date.now() + 25 * 864e5).toISOString();
  const list = [
    ['07844444444', 'د. زينب الربيعي', 'عيادة د. زينب للأطفال', 'أطفال', 'بغداد', 'المنصور — شارع 14 رمضان', 'zainab-kids', 'pro', 1],
    ['07866666661', 'د. علي الموسوي', 'عيادة الموسوي للأسنان', 'أسنان', 'بغداد', 'الكرادة داخل', 'mousawi-dental', 'basic', 1],
    ['07866666662', 'د. حيدر الجبوري', 'عيادة الجبوري الباطنية', 'باطنية', 'البصرة', 'العشار', 'jubouri-im', 'pro', 1],
    ['07866666663', 'د. سارة كاظم', 'عيادة د. سارة النسائية', 'نسائية وتوليد', 'النجف', 'شارع الروان', 'sara-obgyn', 'trial', 0],
    ['07866666664', 'د. مهند عبد الأمير', 'عيادة العيون التخصصية', 'عيون', 'كربلاء', 'حي الحسين', 'eyes-karbala', 'center', 1],
  ];
  const names = ['أم حسن','علي كريم','زهراء محمد','أبو منتظر','نور علي','حسين جاسم','فاطمة عباس','مرتضى سعد','رقية حيدر','أحمد صباح','مريم كاظم','يوسف علي','أم سجاد','كرار حسن','تبارك ناصر','عبدالله فلاح','آية ستار','محمد رضا'];
  for (const [phone, dname, cname, spec, gov, area, slug, plan, open] of list) {
    const uid = db.prepare("INSERT INTO users(phone,name,role,password_hash) VALUES(?,?,'doctor',?)").run('964' + phone.slice(1), dname, hashPassword('123456')).lastInsertRowid;
    const cid = db.prepare(`INSERT INTO clinics(owner_id,slug,name,doctor_name,specialty,governorate,area,address,phone,hours,fee,avg_minutes,is_open,plan,plan_until)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(uid, slug, cname, dname, spec, gov, area, 'قرب الصيدلية — الطابق الأول', '964' + phone.slice(1), 'يومياً 4 العصر – 10 الليل عدا الجمعة', 25000, 8 + (cid_rand(slug) % 6), open, plan, until).lastInsertRowid;
    db.prepare('UPDATE users SET clinic_id=? WHERE id=?').run(cid, uid);
    const ins = db.prepare('INSERT INTO tickets(clinic_id,day,number,name,phone,source,status,token,created_at,called_at,done_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)');
    const isMain = slug === 'zainab-kids';
    for (let d = isMain ? 13 : 0; d >= 0; d--) {
      const total = d === 0 ? (isMain ? 17 : 6 + (cid % 5)) : 18 + ((d * 7) % 12);
      const start = new Date(Date.now() - d * 864e5 - 3 * 3600e3);
      for (let n = 1; n <= total; n++) {
        let status = 'done';
        if (d === 0) status = n <= (isMain ? 8 : 3) ? 'done' : n === (isMain ? 9 : 4) ? 'called' : 'waiting';
        if (d === 0 && !open) status = 'done';
        const created = new Date(start.getTime() + n * 4 * 60e3);
        const called = new Date(start.getTime() + n * 9 * 60e3);
        ins.run(cid, day(d), n, names[(n + d) % names.length], '96478' + String(50000000 + n * 13 + d).slice(0, 8), n % 3 === 0 ? 'online' : 'desk', status,
          crypto.randomBytes(9).toString('base64url'), sql(created), status === 'waiting' ? null : sql(called), status === 'done' ? sql(new Date(called.getTime() + 9 * 60e3)) : null);
      }
    }
    if (isMain) db.prepare("INSERT INTO users(phone,name,role,password_hash,clinic_id) VALUES('9647855555555','نبأ — السكرتيرة','secretary',?,?)").run(hashPassword('123456'), cid);
  }
}
async function seedAzima() {
  const az = require('./azdb');
  if (await az.one("SELECT id FROM az_users WHERE phone='9647877777777'")) return;
  await az.run("INSERT INTO az_users(phone,name,password_hash,role) VALUES('9647700000000','مدير عزيمة',?,'admin')", hashPassword(process.env.ADMIN_PASSWORD || 'admin123'));
  const { id: uid } = await az.run("INSERT INTO az_users(phone,name,password_hash) VALUES('9647877777777','أبو علي',?)", hashPassword('123456'));
  const { id: pid } = await az.run("INSERT INTO az_packages(owner_id,type,title,paid) VALUES(?,'bundle','علي و زهراء',1)", uid);
  const base = { groom: 'علي', bride: 'زهراء', groom_father: 'الحاج حسين الموسوي', bride_father: 'السيد كاظم الحسيني', family: 'الموسوي' };
  const d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const evs = [
    ['demo-mashya', 'mashya', 'all', 'p1-s1-o1', 'm1', { date: d(12), time: '17:00', venue: 'بيت السيد كاظم', address: 'بغداد — الكاظمية' }, 'oud'],
    ['demo-henna', 'henna', 'women', 'p2-s2-o0', 'h1', { date: d(19), time: '18:30', venue: 'قاعة الياسمين', address: 'بغداد — زيونة' }, 'zaffa'],
    ['demo-wedding', 'wedding', 'men', 'p0-s6-o0', 'w1', { date: d(20), time: '19:30', venue: 'قاعة الماسة', address: 'بغداد — المنصور', note: 'جنة الأطفال منازلهم' }, 'qanun'],
    ['demo-wedding-w', 'wedding', 'women', 'p2-s7-o1', 'w10', { date: d(20), time: '18:00', venue: 'قاعة اللؤلؤة', address: 'بغداد — المنصور' }, 'piano'],
  ];
  const names = ['أبو حيدر', 'عائلة الجبوري', 'أم مصطفى', 'سجاد كريم', 'آل الربيعي', 'حسين علي', 'خالة زينب', 'عمار ستار', 'بيت أبو كرار', 'نور الهدى'];
  const msgs = ['ألف مبروك وبالرفاه والبنين 🤍', null, 'الله يتمم عليكم بخير', null, 'مبروك يا علي! جايين إن شاء الله', null];
  for (let i = 0; i < evs.length; i++) {
    const [slug, kind, aud, design, text, f, music] = evs[i];
    const { id: eid } = await az.run('INSERT INTO az_events(package_id,slug,kind,audience,lang,design,header,text_id,fields,music,rsvp,views) VALUES(?,?,?,?,?,?,?,?,?,?,1,?)',
      pid, slug, kind, aud, 'ar', design, kind === 'wedding' ? 'rum21' : 'bism', text, JSON.stringify({ ...base, ...f }), music, 120 + i * 37);
    for (let k = 0; k < 8 + i * 3; k++) await az.run('INSERT INTO az_rsvps(event_id,name,attending,count,message) VALUES(?,?,?,?,?)', eid, names[(k + i) % names.length], k % 7 === 6 ? 0 : 1, 1 + ((k * 3 + i) % 5), msgs[k % msgs.length]);
  }
  // زبائن تجريبيين على مدى 30 يوم (حتى تبين لوحة الإدارة بأرقام واقعية)
  const people = ['حيدر الساعدي', 'مصطفى العبيدي', 'زينب كاظم', 'علي الكعبي', 'سجاد الزبيدي', 'رقية حسن', 'كرار الدليمي', 'ميس عادل', 'أحمد الجبوري', 'نور الشمري', 'ياسر التميمي', 'دعاء فلاح', 'منتظر العامري', 'هبة الربيعي', 'عباس اللامي', 'تبارك سعد', 'حسن المالكي', 'آية جواد', 'محمد الحلي', 'سارة البصري', 'يوسف العزاوي', 'مريم النجفي', 'عمار الفتلاوي', 'غدير صباح'];
  const designs = ['p0-s6-o0', 'p2-s2-o0', 'p3-s1-o1', 'p0-s0-o0', 'p8-s3-o0', 'p5-s0-o1', 'p2-s7-o1', 'p1-s1-o0', 'p9-s5-o0', 'p11-s7-o0'];
  const kinds = [['bundle', ['mashya', 'henna', 'wedding']], ['single', ['wedding']], ['single', ['engagement']], ['business', ['opening']], ['single', ['birthday']], ['single', ['henna']]];
  const price = { single: 15000, bundle: 30000, business: 25000 };
  const methods = ['zaincash', 'zaincash', 'fib', 'manual'];
  const iso = (daysAgo, h = 12) => new Date(Date.now() - daysAgo * 864e5 + h * 36e5 / 10).toISOString();
  for (let i = 0; i < people.length; i++) {
    const ago = Math.floor((i * 29) / people.length);
    const { id: u } = await az.run('INSERT INTO az_users(phone,name,password_hash,created_at) VALUES(?,?,?,?)', '96478' + String(20000000 + i * 4111).slice(0, 8), people[i], hashPassword('123456'), iso(ago, i % 10));
    if (i % 5 === 4) continue; // بعضهم سجّل وما سوّى دعوة
    const [type, ks] = kinds[i % kinds.length];
    const paid = i % 3 !== 2 ? 1 : 0;
    const { id: pk } = await az.run('INSERT INTO az_packages(owner_id,type,title,paid,created_at) VALUES(?,?,?,?,?)', u, type, people[i], paid, iso(Math.max(0, ago - 1), i % 10));
    for (const k of ks) {
      const { id: ev } = await az.run('INSERT INTO az_events(package_id,slug,kind,audience,lang,design,header,text_id,fields,rsvp,views,created_at) VALUES(?,?,?,?,?,?,?,?,?,1,?,?)',
        pk, 'seed' + i + k, k, 'all', i % 9 === 0 ? 'ku' : i % 11 === 0 ? 'en' : 'ar', designs[(i + k.length) % designs.length], 'bism', null, JSON.stringify({ groom: people[i].split(' ')[0], business: people[i] }), 30 + i * 7, iso(Math.max(0, ago - 1)));
      for (let r = 0; r < 3 + (i % 9); r++) await az.run('INSERT INTO az_rsvps(event_id,name,attending,count,created_at) VALUES(?,?,?,?,?)', ev, names[(r + i) % names.length], r % 6 === 5 ? 0 : 1, 1 + (r % 4), iso(Math.max(0, ago - 1 - (r % 3)), r));
    }
    if (paid) await az.run("INSERT INTO az_payments(package_id,amount,method,status,created_at) VALUES(?,?,?,'success',?)", pk, price[type], methods[i % methods.length], iso(Math.max(0, ago - 1), i % 10));
  }
}
function cid_rand(s) { return [...s].reduce((a, c) => a + c.charCodeAt(0), 0); }

if (require.main === module) { demo(); seedAzima().then(() => console.log('Azima demo ready ✔ host 07877777777/123456')); }
module.exports = { ensureAdmin, demo, seedAzima };
