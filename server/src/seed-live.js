// تجهيز قاعدة الإنتاج: حساب مدير + حساب تجربة بباقة عرس جاهزة (بدون زبائن وهميين)
// الاستخدام: ADMIN_PASSWORD=... DEMO_PASSWORD=... node src/seed-live.js
const { hashPassword } = require('./db');
const az = require('./azdb');

(async () => {
  const adminPw = process.env.ADMIN_PASSWORD, demoPw = process.env.DEMO_PASSWORD;
  if (!adminPw || !demoPw) throw new Error('ADMIN_PASSWORD و DEMO_PASSWORD مطلوبة');
  const up = async (phone, email, name, pw, role) => {
    const ex = await az.one('SELECT id FROM az_users WHERE phone=? OR email=?', phone, email);
    if (ex) { await az.run('UPDATE az_users SET password_hash=?, role=?, name=? WHERE id=?', hashPassword(pw), role, name, ex.id); return ex.id; }
    return (await az.run('INSERT INTO az_users(phone,email,name,password_hash,role) VALUES(?,?,?,?,?)', phone, email, name, hashPassword(pw), role)).id;
  };
  await up('9647700000000', 'admin@azima.app', 'مدير عزيمة', adminPw, 'admin');
  const uid = await up('9647877777777', 'demo@azima.app', 'أبو علي', demoPw, 'host');
  if (!(await az.one("SELECT id FROM az_events WHERE slug='demo-wedding'"))) {
    const { id: pid } = await az.run("INSERT INTO az_packages(owner_id,type,title,paid) VALUES(?,'bundle','علي و زهراء',1)", uid);
    const base = { groom: 'علي', bride: 'زهراء', groom_father: 'الحاج حسين الموسوي', bride_father: 'السيد كاظم الحسيني', family: 'الموسوي', font: 'diwani' };
    const d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const evs = [
      ['demo-mashya', 'mashya', 'all', 'lux-04', 'm1', { date: d(12), time: '17:00', venue: 'بيت السيد كاظم', address: 'بغداد — الكاظمية' }, 'oud'],
      ['demo-henna', 'henna', 'women', 'lux-06', 'h1', { date: d(19), time: '18:30', venue: 'قاعة الياسمين', address: 'بغداد — زيونة' }, 'zaffa'],
      ['demo-wedding', 'wedding', 'men', 'lux-02', 'w1', { date: d(20), time: '19:30', venue: 'قاعة الماسة', address: 'بغداد — المنصور', note: 'جنة الأطفال منازلهم' }, 'qanun'],
      ['demo-wedding-w', 'wedding', 'women', 'lux-03', 'w10', { date: d(20), time: '18:00', venue: 'قاعة اللؤلؤة', address: 'بغداد — المنصور' }, 'piano'],
    ];
    const names = ['أبو حيدر', 'عائلة الجبوري', 'أم مصطفى', 'سجاد كريم', 'آل الربيعي', 'حسين علي', 'خالة زينب', 'عمار ستار'];
    const msgs = ['ألف مبروك وبالرفاه والبنين 🤍', null, 'الله يتمم عليكم بخير', null];
    for (let i = 0; i < evs.length; i++) {
      const [slug, kind, aud, design, text, f, music] = evs[i];
      const { id: eid } = await az.run('INSERT INTO az_events(package_id,slug,kind,audience,lang,design,header,text_id,fields,music,rsvp) VALUES(?,?,?,?,?,?,?,?,?,?,1)',
        pid, slug, kind, aud, 'ar', design, kind === 'wedding' ? 'rum21' : 'bism', text, JSON.stringify({ ...base, ...f }), music);
      for (let k = 0; k < 4 + i; k++) await az.run('INSERT INTO az_rsvps(event_id,name,attending,count,message) VALUES(?,?,?,?,?)', eid, names[(k + i) % names.length], k % 5 === 4 ? 0 : 1, 1 + ((k * 3 + i) % 4), msgs[k % msgs.length]);
    }
  }
  console.log('✔ جاهز');
})().catch((e) => { console.error(e.message); process.exit(1); });
