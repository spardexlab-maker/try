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
  console.log('Demo seeded ✔  provider 07811111111/123456 · collector 07822222222/123456 · subscriber 07833333333 (OTP)');
}

if (require.main === module) demo();
module.exports = { ensureAdmin, demo };
