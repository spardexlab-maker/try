import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Stethoscope, Monitor, MessageCircle, Smartphone, BellRing, BarChart3, ArrowLeft, Check, Clock, Zap, Search } from 'lucide-react';
import { Logo, Aurora, Reveal, ease } from '../../ui';

// محاكاة حية للطابور على الهاتف
function LiveDemo() {
  const [cur, setCur] = useState(9);
  useEffect(() => { const t = setInterval(() => setCur((c) => (c >= 14 ? 9 : c + 1)), 2200); return () => clearInterval(t); }, []);
  const mine = 14, ahead = Math.max(0, mine - cur - 1);
  const called = cur === mine;
  const near = !called && ahead <= 2;
  const C = 2 * Math.PI * 70;
  const color = called ? '#34d3a6' : near ? '#f5b81f' : '#38bdf8';
  return (
    <div className="relative mx-auto h-[30rem] w-full max-w-md">
      {/* الهاتف */}
      <motion.div initial={{ opacity: 0, y: 50, rotate: 4 }} animate={{ opacity: 1, y: 0, rotate: 4 }} transition={{ duration: 1, ease }} className="absolute left-4 top-0 z-10 w-[230px] sm:left-10">
        <div className="animate-float rounded-[2.4rem] border border-white/15 bg-ink-900 p-2.5 shadow-[0_40px_100px_-20px_rgba(56,189,248,.4)]">
          <div className="rounded-[2rem] bg-gradient-to-b from-ink-800 to-ink-950 px-4 pb-6 pt-8 text-center">
            <p className="text-[10px] text-slate-400">عيادة د. زينب للأطفال</p>
            <div className="relative mx-auto mt-3 grid h-40 w-40 place-items-center">
              {called && <motion.span className="absolute inset-0 rounded-full border-2 border-mint-400" animate={{ scale: [1, 1.4], opacity: [0.8, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />}
              <svg viewBox="0 0 160 160" className="absolute inset-0 -rotate-90">
                <circle cx="80" cy="80" r="70" stroke="rgba(255,255,255,.08)" strokeWidth="8" fill="none" />
                <motion.circle cx="80" cy="80" r="70" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={C}
                  animate={{ strokeDashoffset: C * (ahead / 6), stroke: color }} transition={{ duration: 0.8, ease }} />
              </svg>
              <div><p className="text-[10px] text-slate-400">رقمك</p><p className="font-display text-5xl font-bold num">{mine}</p></div>
            </div>
            <AnimatePresence mode="wait">
              <motion.p key={cur} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 font-display text-lg font-bold" style={{ color }}>
                {called ? 'دورك هسه! 🔔' : near ? `باقي ${ahead} قبلك` : `قدامك ${ahead} مراجعين`}
              </motion.p>
            </AnimatePresence>
            <p className="text-[10px] text-slate-500">~{ahead * 9} دقيقة</p>
          </div>
        </div>
      </motion.div>
      {/* التلفزيون */}
      <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, delay: 0.3, ease }} className="absolute bottom-4 right-0 w-[280px] sm:w-[320px]">
        <div className="rounded-2xl border border-white/10 bg-ink-900 p-2 shadow-2xl">
          <div className="flex items-center gap-4 rounded-xl bg-gradient-to-br from-ink-800 to-ink-950 p-4">
            <div className="flex-1 text-center">
              <p className="text-[10px] text-slate-400">الدور الحالي</p>
              <AnimatePresence mode="popLayout">
                <motion.p key={cur} initial={{ rotateX: -90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: 90, opacity: 0 }} className="font-display text-6xl font-bold text-sky-200 num">{cur}</motion.p>
              </AnimatePresence>
            </div>
            <div className="space-y-1">{[1, 2, 3].map((i) => <p key={i} className={`rounded-lg px-3 py-1 text-sm font-bold num ${i === 1 ? 'bg-volt-400/20 text-volt-200' : 'bg-white/5'}`}>{cur + i}</p>)}</div>
          </div>
        </div>
        <div className="mx-auto h-4 w-16 bg-ink-800" /><div className="mx-auto h-1.5 w-28 rounded-full bg-ink-700" />
      </motion.div>
      {/* إشعار واتساب */}
      <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.4, type: 'spring' }} className="glass absolute right-6 top-10 z-20 rounded-2xl px-4 py-3 shadow-2xl">
        <div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-full bg-[#25D366]/20 text-[#25D366]"><MessageCircle size={16} /></div>
          <div><p className="text-xs font-semibold">رقمك 14 — تابع دورك</p><p className="text-[10px] text-slate-400">من العيادة · واتساب</p></div></div>
      </motion.div>
    </div>
  );
}

const PLANS = [
  { n: 'عيادة', p: 30000, f: ['طابور مباشر + شاشة TV', 'روابط واتساب للمراجعين', 'سكرتير واحد'] },
  { n: 'عيادة برو', p: 50000, hot: true, f: ['كل ميزات «عيادة»', 'حجز الدور من البيت', '5 سكرتارية', 'إحصائيات ودخل الكشفيات'] },
  { n: 'مجمّع طبي', p: 120000, f: ['لعدة أطباء', '20 سكرتير', 'دعم أولوية'] },
];

export default function DawriLanding() {
  return (
    <div className="relative overflow-x-hidden">
      <Aurora />
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2"><Logo withText={false} /><span className="font-display text-2xl font-bold">دوري</span></div>
          <div className="flex items-center gap-2">
            <Link to="/doctors" className="btn-ghost hidden !px-4 !py-2 text-sm sm:inline-flex"><Search size={15} /> دليل العيادات</Link>
            <Link to="/login" className="btn-ghost !px-4 !py-2 text-sm">دخول</Link>
            <Link to="/dawri/register" className="btn-primary !px-4 !py-2 text-sm">سجّل عيادتك</Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-10 pt-12 md:grid-cols-2 md:pt-20">
        <div>
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="chip border border-sky-400/30 bg-sky-400/10 !px-3 !py-1.5 text-sky-300"><Stethoscope size={14} /> للعيادات الخاصة بالعراق</motion.span>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.25] sm:text-5xl lg:text-6xl">
            <motion.span className="block" initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0)' }} transition={{ duration: 0.8, ease }}>لا تنتظر بالممر.</motion.span>
            <motion.span className="block bg-gradient-to-l from-sky-300 via-mint-300 to-volt-300 bg-clip-text text-transparent" initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0)' }} transition={{ delay: 0.2, duration: 0.8, ease }}>تابع دورك من موبايلك.</motion.span>
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-6 max-w-lg text-lg leading-8 text-slate-300">
            السكرتير يعطي المراجع رقم ويدزله رابط بالواتساب. المراجع يشوف <b className="text-white">«قدامك 4 — تقريباً 35 دقيقة»</b> مباشرة، ويروح يقضي شغله ويرجع على دوره. وشاشة بالعيادة تعرض الدور الحالي.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/dawri/register" className="btn-primary text-base">جرّب 30 يوم مجاناً <ArrowLeft size={18} /></Link>
            <Link to="/c/zainab-kids" className="btn-ghost text-base">شوف عيادة تجريبية</Link>
          </motion.div>
        </div>
        <LiveDemo />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['للمراجع', 'ما يضيّع ساعتين بالممر. يعرف دوره بالضبط ويجي على وقته — خصوصاً الأم ويّا طفل مريض، وكبار السن.', Smartphone, 'text-sky-300'],
            ['للسكرتير', 'زر واحد «التالي». ماكو صياح بالأسماء ولا أوراق، وماكو «دكتور شوكت دوري؟» كل خمس دقايق.', Zap, 'text-volt-300'],
            ['للطبيب', 'عيادة منظمة وصورة محترمة. حجز من البيت يزيد المراجعين، وإحصائيات يومية بالأرقام.', BarChart3, 'text-mint-300'],
          ].map(([t, d, I, c], i) => (
            <Reveal key={t} delay={i * 0.1} className="card">
              <div className={`grid h-12 w-12 place-items-center rounded-2xl bg-white/5 ${c}`}><I size={22} /></div>
              <p className="mt-4 font-display text-xl font-bold">{t}</p>
              <p className="mt-2 text-sm leading-7 text-slate-400">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <Reveal><h2 className="text-center font-display text-3xl font-bold sm:text-4xl">كل اللي تحتاجه العيادة</h2></Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[[Monitor, 'شاشة صالة الانتظار', 'افتح الرابط على أي تلفزيون ذكي. الأرقام تتبدل بحركة وصوت تنبيه.'],
            [MessageCircle, 'رابط بالواتساب', 'كل مراجع ياخذ رابط متابعة مباشرة بضغطة — بدون أي اشتراك واتساب مدفوع.'],
            [BellRing, 'تنبيه لما يقرب الدور', 'الموبايل يرن ويهتز لما يبقى مراجعين اثنين قبله.'],
            [Clock, 'وقت انتظار ذكي', 'يحسب معدل وقت المريض من شغل اليوم الفعلي.']].map(([I, t, d], i) => (
            <Reveal key={t} delay={i * 0.06}><motion.div whileHover={{ y: -6 }} className="card h-full"><I size={22} className="text-sky-300" /><p className="mt-3 font-display font-bold">{t}</p><p className="mt-1 text-sm leading-6 text-slate-400">{d}</p></motion.div></Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <Reveal><h2 className="text-center font-display text-3xl font-bold sm:text-4xl">أقل من <span className="text-grad">كشفيتين بالشهر</span></h2></Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {PLANS.map((p, i) => (
            <Reveal key={p.n} delay={i * 0.1}>
              <motion.div whileHover={{ y: -8 }} className={`card relative h-full ${p.hot ? 'border-sky-400/50 bg-sky-400/[0.06] shadow-[0_0_40px_-8px_rgba(56,189,248,.5)]' : ''}`}>
                {p.hot && <span className="chip absolute -top-3 right-6 bg-gradient-to-l from-sky-300 to-mint-300 text-ink-950">الأكثر طلباً</span>}
                <p className="font-display text-xl font-bold">{p.n}</p>
                <p className="mt-4"><span className="font-display text-4xl font-bold num">{p.p.toLocaleString('en')}</span> <span className="text-slate-400">د.ع / شهر</span></p>
                <ul className="mt-6 space-y-3 text-sm">{p.f.map((x) => <li key={x} className="flex items-center gap-2"><Check size={16} className="text-sky-300" /> {x}</li>)}</ul>
                <Link to="/dawri/register" className={`${p.hot ? 'btn-primary' : 'btn-ghost'} mt-8 w-full`}>ابدأ التجربة</Link>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-sm text-slate-500">
        <p>دوري — من منصة <Link to="/" className="text-slate-300">وصل</Link> · صُنع للعراق 🇮🇶</p>
      </footer>
    </div>
  );
}
