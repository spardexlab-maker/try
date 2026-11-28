import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef, useState } from 'react';
import { Zap, Wifi, Bus, Droplet, Dumbbell, MessageCircle, QrCode, Wallet, BarChart3, ShieldCheck, Smartphone, Users, ArrowLeft, Check, ChevronDown, Receipt, BellRing } from 'lucide-react';
import { Logo, Aurora, Reveal, AnimatedNumber, ease } from '../ui';

const KINDS = [
  { icon: Zap, t: 'المولدات الأهلية', d: 'تسعيرة الأمبير، الخط الذهبي، جدول التشغيل', c: 'text-volt-300' },
  { icon: Wifi, t: 'وكلاء الإنترنت', d: 'اشتراكات الأبراج والفايبر الشهرية', c: 'text-sky-300' },
  { icon: Bus, t: 'خطوط الطلاب', d: 'أجور الخط الشهرية لكل طالب', c: 'text-mint-300' },
  { icon: Droplet, t: 'ماء RO', d: 'اشتراكات التوصيل الشهرية', c: 'text-cyan-300' },
  { icon: Dumbbell, t: 'النوادي والدورات', d: 'الجيم، الروضات، المدرّسين', c: 'text-rose-300' },
];

const FEATURES = [
  { icon: Receipt, t: 'فواتير الشهر بضغطة', d: 'تكتب سعر الأمبير لهذا الشهر وكل الوصولات تطلع لكل المشتركين فوراً.' },
  { icon: MessageCircle, t: 'تذكير واتساب', d: 'رسالة جاهزة لكل مشترك متأخر فيها رابط الدفع. بدون اتصالات وبدون إحراج.' },
  { icon: Wallet, t: 'زين كاش و FIB', d: 'المشترك يدفع من موبايله بدقيقة — والجابي ما يحتاج يطرق الباب.' },
  { icon: QrCode, t: 'وصل برمز QR', d: 'اطبع الوصل الورقي المعتاد، بس عليه رمز يمسحه المشترك ويدفع.' },
  { icon: Users, t: 'تطبيق الجابي', d: 'قائمة المتأخرين حسب الزقاق، تسجيل الدفع النقدي وكل دينار محسوب.' },
  { icon: BarChart3, t: 'أرباحك الحقيقية', d: 'الكاز والرواتب والصيانة مقابل المحصّل. تعرف ربحك الصافي كل شهر.' },
];

const PLANS = [
  { k: 'basic', n: 'أساسي', p: 25000, f: ['حتى 250 مشترك', 'فواتير ووصولات QR', 'تذكير واتساب', 'دفع إلكتروني'] },
  { k: 'pro', n: 'احترافي', p: 50000, hot: true, f: ['حتى 1000 مشترك', 'كل ميزات الأساسي', 'حسابات جباة', 'تقارير الأرباح والمصاريف', 'إعلانات وبلاغات'] },
  { k: 'business', n: 'مؤسسات', p: 100000, f: ['مشتركين بلا حدود', 'عدة مولدات / فروع', 'دعم أولوية', 'تصدير البيانات'] },
];

const FAQ = [
  ['هل المشترك يحتاج ينزّل تطبيق؟', 'لا. يوصله رابط بالواتساب أو يمسح الـQR على الوصل ويدفع مباشرة. وإذا يريد، يدخل برقمه ويشوف كل اشتراكاته بمكان واحد.'],
  ['شلون أستلم فلوس الدفع الإلكتروني؟', 'تربط محفظة زين كاش أو حساب FIB، والمبلغ يوصلك كامل. المنصة تأخذ عمولة صغيرة جداً من الدافع فقط.'],
  ['المشتركين الكبار بالعمر يدفعون كاش — شنو الحل؟', 'الجابي يسجل الدفع النقدي من تطبيقه بثانية، والوصل يتحدث عند الكل. النقدي والإلكتروني بنفس الدفتر.'],
  ['إذا الإنترنت ضعيف؟', 'التطبيق خفيف ويشتغل كتطبيق موبايل (PWA) حتى على الشبكات الضعيفة.'],
];

function PhoneMock() {
  const rows = [
    { n: 'أبو حيدر', a: '60,000', s: 'paid', u: '5 أمبير' },
    { n: 'أم زينب', a: '120,000', s: 'unpaid', u: '10 أمبير' },
    { n: 'مصطفى كريم', a: '72,000', s: 'paid', u: '6 أمبير' },
    { n: 'علي جبار', a: '96,000', s: 'partial', u: '8 أمبير' },
  ];
  const st = { paid: ['مدفوع', 'bg-mint-400/15 text-mint-300'], unpaid: ['متأخر', 'bg-rose-400/15 text-rose-300'], partial: ['جزئي', 'bg-volt-400/15 text-volt-300'] };
  return (
    <motion.div initial={{ opacity: 0, y: 60, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: -4 }} transition={{ duration: 1.1, delay: 0.3, ease }} className="relative mx-auto w-[290px]">
      <div className="animate-float">
        <div className="relative rounded-[2.8rem] border border-white/15 bg-ink-900 p-3 shadow-[0_40px_120px_-20px_rgba(52,211,166,.35)]">
          <div className="absolute left-1/2 top-3 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
          <div className="overflow-hidden rounded-[2.2rem] bg-gradient-to-b from-ink-800 to-ink-950 px-4 pb-5 pt-10">
            <div className="flex items-center justify-between">
              <div><p className="text-[11px] text-slate-400">مولدة الزهراء</p><p className="font-display text-sm font-bold">تشرين الثاني</p></div>
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-volt-400/15 text-volt-300"><Zap size={16} /></div>
            </div>
            <div className="mt-4 rounded-2xl bg-gradient-to-l from-mint-500/25 to-mint-400/5 p-4">
              <p className="text-[11px] text-slate-300">المحصّل هذا الشهر</p>
              <p className="mt-1 font-display text-2xl font-bold num"><AnimatedNumber value={2448000} /> <span className="text-xs">د.ع</span></p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div className="h-full rounded-full bg-gradient-to-l from-mint-300 to-volt-400" initial={{ width: 0 }} animate={{ width: '78%' }} transition={{ duration: 2, delay: 1, ease }} />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {rows.map((r, i) => (
                <motion.div key={r.n} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.2 + i * 0.15, duration: 0.6, ease }}
                  className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-3 py-2.5">
                  <div><p className="text-xs font-semibold">{r.n}</p><p className="text-[10px] text-slate-500">{r.u}</p></div>
                  <div className="text-left"><p className="text-xs font-bold num">{r.a}</p><span className={`chip !px-1.5 !py-0 !text-[9px] ${st[r.s][1]}`}>{st[r.s][0]}</span></div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* بطاقات عائمة */}
      <motion.div initial={{ opacity: 0, scale: 0.7, x: 40 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ delay: 2, duration: 0.7, ease }}
        className="glass absolute -right-16 top-24 hidden rounded-2xl px-4 py-3 shadow-2xl sm:block">
        <div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-full bg-mint-400/20 text-mint-300"><Check size={16} /></div>
          <div><p className="text-xs font-semibold">تم الدفع بزين كاش</p><p className="text-[10px] text-slate-400">60,000 د.ع · الآن</p></div></div>
      </motion.div>
      <motion.div initial={{ opacity: 0, scale: 0.7, x: -40 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ delay: 2.4, duration: 0.7, ease }}
        className="glass absolute -left-20 bottom-24 hidden rounded-2xl px-4 py-3 shadow-2xl sm:block">
        <div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-full bg-[#25D366]/20 text-[#25D366]"><BellRing size={16} /></div>
          <div><p className="text-xs font-semibold">12 تذكير واتساب</p><p className="text-[10px] text-slate-400">أُرسلت للمتأخرين</p></div></div>
      </motion.div>
    </motion.div>
  );
}

// خط كهرباء متحرك بين المزوّد والمشترك
function PowerLine() {
  return (
    <svg viewBox="0 0 1200 120" className="h-24 w-full" preserveAspectRatio="none">
      <defs><linearGradient id="pl" x1="0" x2="1"><stop offset="0" stopColor="#34d3a6" stopOpacity="0" /><stop offset=".5" stopColor="#34d3a6" /><stop offset="1" stopColor="#f5b81f" stopOpacity="0" /></linearGradient></defs>
      <path d="M0 60 Q 150 10 300 60 T 600 60 T 900 60 T 1200 60" stroke="rgba(255,255,255,.08)" strokeWidth="2" fill="none" />
      <motion.path d="M0 60 Q 150 10 300 60 T 600 60 T 900 60 T 1200 60" stroke="url(#pl)" strokeWidth="3" fill="none" strokeLinecap="round"
        strokeDasharray="160 1400" animate={{ strokeDashoffset: [1560, 0] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' }} />
    </svg>
  );
}

export default function Landing() {
  const hero = useRef(null);
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const [faq, setFaq] = useState(0);

  return (
    <div className="relative overflow-x-hidden">
      <Aurora />
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-slate-300 md:flex">
            <a href="#features" className="hover:text-white">المميزات</a>
            <a href="#how" className="hover:text-white">شلون يشتغل</a>
            <a href="#pricing" className="hover:text-white">الأسعار</a>
            <a href="#faq" className="hover:text-white">الأسئلة</a>
            <Link to="/dawri" className="text-sky-300 hover:text-white">دوري للعيادات ✦</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn-ghost !px-4 !py-2 text-sm">دخول</Link>
            <Link to="/register" className="btn-primary !px-4 !py-2 text-sm">ابدأ مجاناً</Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section ref={hero} className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-10 pt-14 md:grid-cols-2 md:pt-24">
        <motion.div style={{ y, opacity: fade }}>
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="chip border border-mint-400/30 bg-mint-400/10 !px-3 !py-1.5 text-mint-300">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-mint-400" /></span>
            أول منصة عراقية للاشتراكات الشهرية
          </motion.span>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.25] sm:text-5xl lg:text-6xl">
            {['خلّي', 'الجباية', 'تجيك'].map((w, i) => (
              <motion.span key={w} className="inline-block" initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.15 + i * 0.12, duration: 0.8, ease }}>{w}&nbsp;</motion.span>
            ))}
            <br />
            <motion.span className="text-grad inline-block" initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.55, duration: 0.8, ease }}>
              بدل ما تروح إلها
            </motion.span>
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-6 max-w-lg text-lg leading-8 text-slate-300">
            وصل يدير مشتركين مولدتك أو برج الإنترنت أو خط الطلاب: فواتير شهرية تلقائية، تذكير واتساب، ودفع بـ<b className="text-white">زين كاش</b> و<b className="text-white">FIB</b> — والنقدي محسوب ويّا الجابي.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, ease }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary text-base">جرّب 30 يوم مجاناً <ArrowLeft size={18} /></Link>
            <Link to="/login?demo=1" className="btn-ghost text-base">شوف النسخة التجريبية</Link>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }} className="mt-8 flex flex-wrap items-center gap-5 text-sm text-slate-400">
            <span className="flex items-center gap-1.5"><ShieldCheck size={16} className="text-mint-400" /> بدون بطاقة</span>
            <span className="flex items-center gap-1.5"><Smartphone size={16} className="text-mint-400" /> موبايل + ويب</span>
            <span className="flex items-center gap-1.5"><MessageCircle size={16} className="text-mint-400" /> دعم بالواتساب</span>
          </motion.div>
        </motion.div>
        <PhoneMock />
      </section>

      <PowerLine />

      {/* الأرقام */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            [4500000, '+', 'بيت عراقي يعتمد على المولدة'],
            [30, '%', 'من الفلوس تتأخر كل شهر'],
            [3, ' أيام', 'يقضيها الجابي يطرق الأبواب'],
            [60, ' ثانية', 'حتى يدفع المشترك بوصل'],
          ].map(([v, s, t], i) => (
            <Reveal key={t} delay={i * 0.08} className="card text-center">
              <p className="font-display text-3xl font-bold text-grad"><AnimatedNumber value={v} />{s}</p>
              <p className="mt-2 text-sm text-slate-400">{t}</p>
            </Reveal>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-600">أرقام تقديرية للتوضيح</p>
      </section>

      {/* أنواع الخدمات */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <Reveal><h2 className="text-center font-display text-3xl font-bold sm:text-4xl">كل خدمة تنجبى <span className="text-grad">شهرياً</span></h2></Reveal>
        <Reveal delay={0.1}><p className="mx-auto mt-3 max-w-xl text-center text-slate-400">بالعراق ملايين البيوت تدفع كل شهر لأكثر من جهة بالزقاق. وصل يجمعهم بمكان واحد.</p></Reveal>
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-5">
          {KINDS.map((k, i) => (
            <Reveal key={k.t} delay={i * 0.07}>
              <motion.div whileHover={{ y: -6, rotate: -1 }} className="card h-full text-center">
                <div className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/5 ${k.c}`}><k.icon size={26} /></div>
                <p className="mt-4 font-display font-bold">{k.t}</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">{k.d}</p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* المميزات */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-14">
        <Reveal><h2 className="font-display text-3xl font-bold sm:text-4xl">دفتر الجباية… <span className="text-grad">صار ذكي</span></h2></Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.t} delay={i * 0.06}>
              <motion.div whileHover={{ scale: 1.02 }} className="card group relative h-full overflow-hidden">
                <div className="absolute -left-16 -top-16 h-40 w-40 rounded-full bg-mint-400/0 blur-3xl transition duration-700 group-hover:bg-mint-400/20" />
                <div className="relative grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-mint-400/25 to-volt-400/10 text-mint-300"><f.icon size={22} /></div>
                <p className="relative mt-4 font-display text-lg font-bold">{f.t}</p>
                <p className="relative mt-2 text-sm leading-7 text-slate-400">{f.d}</p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* كيف يعمل */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-14">
        <Reveal><h2 className="text-center font-display text-3xl font-bold sm:text-4xl">ثلاث خطوات <span className="text-grad">وخلصت</span></h2></Reveal>
        <div className="relative mt-12 grid gap-6 md:grid-cols-3">
          <div className="absolute inset-x-10 top-10 hidden h-px bg-gradient-to-l from-transparent via-mint-400/40 to-transparent md:block" />
          {[
            ['1', 'سجّل مشتركينك', 'الاسم، الرقم، عدد الأمبيرات. أو خلي الجابي يضيفهم من موبايله.'],
            ['2', 'أصدر فواتير الشهر', 'تكتب سعر الأمبير (تسعيرة المحافظة) وكل الفواتير تطلع بضغطة.'],
            ['3', 'استلم فلوسك', 'تذكير واتساب، دفع بزين كاش و FIB، والنقدي يسجله الجابي.'],
          ].map(([n, t, d], i) => (
            <Reveal key={n} delay={i * 0.15} className="relative text-center">
              <motion.div whileInView={{ scale: [0.6, 1.1, 1] }} viewport={{ once: true }} transition={{ delay: i * 0.15 + 0.2, duration: 0.6 }}
                className="relative mx-auto grid h-20 w-20 place-items-center rounded-full border border-mint-400/30 bg-ink-900 font-display text-3xl font-bold text-mint-300 shadow-glow">{n}</motion.div>
              <p className="mt-5 font-display text-lg font-bold">{t}</p>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-7 text-slate-400">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* الأسعار */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-14">
        <Reveal><h2 className="text-center font-display text-3xl font-bold sm:text-4xl">أسعار <span className="text-grad">أقل من راتب جابي ليوم واحد</span></h2></Reveal>
        <Reveal delay={0.1}><p className="mt-3 text-center text-slate-400">أول 30 يوم مجاناً بكل الميزات · خصم 20% على الاشتراك السنوي</p></Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {PLANS.map((p, i) => (
            <Reveal key={p.k} delay={i * 0.1}>
              <motion.div whileHover={{ y: -8 }} className={`card relative h-full ${p.hot ? 'border-mint-400/50 bg-mint-400/[0.06] shadow-glow' : ''}`}>
                {p.hot && <span className="chip absolute -top-3 right-6 bg-gradient-to-l from-mint-400 to-volt-400 text-ink-950">الأكثر طلباً</span>}
                <p className="font-display text-xl font-bold">{p.n}</p>
                <p className="mt-4"><span className="font-display text-4xl font-bold num">{p.p.toLocaleString('en')}</span> <span className="text-slate-400">د.ع / شهر</span></p>
                <ul className="mt-6 space-y-3 text-sm">
                  {p.f.map((f) => <li key={f} className="flex items-center gap-2"><Check size={16} className="text-mint-400" /> {f}</li>)}
                </ul>
                <Link to="/register" className={`${p.hot ? 'btn-primary' : 'btn-ghost'} mt-8 w-full`}>ابدأ التجربة</Link>
              </motion.div>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">للمشترك: الدفع الإلكتروني عليه رسوم خدمة صغيرة (1% بحد أقصى 1,000 د.ع). النقدي مجاني.</p>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-14">
        <Reveal><h2 className="text-center font-display text-3xl font-bold">أسئلة تتكرر</h2></Reveal>
        <div className="mt-8 space-y-3">
          {FAQ.map(([q, a], i) => (
            <Reveal key={q} delay={i * 0.05}>
              <button onClick={() => setFaq(faq === i ? -1 : i)} className="card w-full text-right">
                <div className="flex items-center justify-between gap-4"><span className="font-semibold">{q}</span>
                  <motion.span animate={{ rotate: faq === i ? 180 : 0 }}><ChevronDown size={18} className="text-slate-400" /></motion.span></div>
                <motion.div initial={false} animate={{ height: faq === i ? 'auto' : 0, opacity: faq === i ? 1 : 0 }} className="overflow-hidden">
                  <p className="pt-3 text-sm leading-7 text-slate-400">{a}</p>
                </motion.div>
              </button>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2.5rem] border border-mint-400/20 bg-gradient-to-l from-mint-500/20 via-ink-900 to-volt-500/10 p-10 text-center sm:p-16">
            <motion.div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-mint-400/25 blur-3xl" animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 6, repeat: Infinity }} />
            <h2 className="relative font-display text-3xl font-bold sm:text-5xl">جاهز تريّح راسك من الجباية؟</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-slate-300">سجّل بدقيقتين، ضيف مشتركينك، وخلي وصل يشتغل بدالك.</p>
            <Link to="/register" className="btn-volt relative mt-8 text-lg">ابدأ مجاناً الآن <Zap size={18} /></Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-sm text-slate-500">
        <div className="flex justify-center"><Logo size={28} /></div>
        <p className="mt-3">صُنع للعراق 🇮🇶 · © {new Date().getFullYear()} وصل</p>
      </footer>
    </div>
  );
}
