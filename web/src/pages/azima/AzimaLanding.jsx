import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Check, Palette, Users, Music, Languages, MapPin, Printer, Crown } from 'lucide-react';
import { Reveal, AnimatedNumber, ease } from '../../ui';
import InvitationCard from '../../azima/InvitationCard';
import { designById } from '../../azima/designs';

const SAMPLE = { kind: 'wedding', audience: 'all', lang: 'ar', header: 'rum21', text_id: 'w2', fields: { groom: 'علي', bride: 'زهراء', date: '2027-04-15', time: '19:30', venue: 'قاعة الماسة', address: 'بغداد — المنصور' }, rsvp: false };
const SHOWCASE = ['lux-02', 'lux-01', 'lux-03', 'lux-06', 'lux-14', 'lux-15', 'lux-08', 'lux-17'];

function Envelope() {
  // ظرف يفتح ويطلع منه الكارت — حركة الواجهة الرئيسية
  return (
    <div className="relative mx-auto h-[26rem] w-full max-w-sm">
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 1, ease }} className="absolute inset-x-6 bottom-6 h-52 rounded-2xl shadow-2xl" style={{ background: 'linear-gradient(160deg,#1d160a,#0b0b0f)', border: '1px solid #d4af3766' }} />
      <motion.div className="absolute inset-x-10 bottom-16 z-10" initial={{ y: 60, opacity: 0 }} animate={{ y: -110, opacity: 1 }} transition={{ delay: 1.4, duration: 1.2, ease }}>
        <div className="origin-top scale-[0.72]"><InvitationCard inv={{ ...SAMPLE, design: 'p0-s6-o0' }} mode="mini" /></div>
      </motion.div>
      <div className="absolute inset-x-6 bottom-6 z-20 h-40 rounded-b-2xl" style={{ background: 'linear-gradient(0deg,#121016,#1a140b)', clipPath: 'polygon(0 30%,50% 0,100% 30%,100% 100%,0 100%)' }} />
      <motion.div className="absolute inset-x-6 bottom-[12.5rem] z-30 h-28 origin-bottom" style={{ background: 'linear-gradient(0deg,#d4af37,#f3d98b)', clipPath: 'polygon(0 100%,100% 100%,50% 0)' }}
        initial={{ rotateX: 0 }} animate={{ rotateX: 180, opacity: 0.4 }} transition={{ delay: 0.8, duration: 0.8, ease }} />
      <motion.div className="absolute bottom-[10.5rem] left-1/2 z-40 grid h-16 w-16 -translate-x-1/2 place-items-center rounded-full text-xl text-[#121016] shadow-xl" style={{ background: 'radial-gradient(circle at 35% 30%,#f3d98b,#d4af37 70%)', fontFamily: '"Aref Ruqaa", serif' }}
        initial={{ scale: 1 }} animate={{ scale: 0, opacity: 0 }} transition={{ delay: 0.5, duration: 0.4 }}>ع ز</motion.div>
    </div>
  );
}

export default function AzimaLanding() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % SHOWCASE.length), 2600); return () => clearInterval(t); }, []);
  return (
    <div className="relative overflow-x-hidden" style={{ background: 'radial-gradient(ellipse at top, #1d160a 0%, #060b14 55%)' }}>
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="font-display text-3xl font-bold" style={{ fontFamily: '"Aref Ruqaa", serif', color: '#e8c766' }}>عزيمة</span>
          <div className="flex gap-2">
            <Link to="/azima/login" className="btn-ghost !px-4 !py-2 text-sm">دخول</Link>
            <Link to="/azima/register" className="btn-volt !px-4 !py-2 text-sm">سوّي دعوتك</Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-10 pt-10 md:grid-cols-2 md:pt-16">
        <div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="chip border border-volt-400/30 bg-volt-400/10 !px-3 !py-1.5 text-volt-300">💌 دعوات إلكترونية متحركة — أول مرة بالعراق</motion.p>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.3] sm:text-6xl">
            <motion.span className="block" initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0)' }} transition={{ duration: 0.9, ease }}>عزيمتك،</motion.span>
            <motion.span className="block bg-gradient-to-l from-volt-200 via-volt-400 to-volt-600 bg-clip-text text-transparent" style={{ fontFamily: '"Aref Ruqaa", serif' }} initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0)' }} transition={{ delay: 0.25, duration: 0.9, ease }}>تفتح بحركة وتعرف منو جاي</motion.span>
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-6 max-w-lg text-lg leading-8 text-slate-300">
            دعوة عرس أو حنة أو مشية أو افتتاح: تنفتح بظرف متحرك، وبيها موسيقى وعدّ تنازلي وخريطة القاعة. والأهم <b className="text-white">عداد يبيّن شكد ضيف أكد حضوره</b>، حتى تعرف شكد تحجز أكل وكراسي.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/azima/register" className="btn-volt text-base">سوّي دعوتك مجاناً <ArrowLeft size={18} /></Link>
            <a href="#designs" className="btn-ghost text-base">شوف التصاميم</a>
          </motion.div>
        </div>
        <Envelope />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[[248, 'تصميم'], [163, 'نص جاهز'], [3, 'لغات: عربي، كوردي، English'], [9, 'أنواع مناسبات']].map(([v, t], k) => (
            <Reveal key={t} delay={k * 0.08} className="card text-center"><p className="font-display text-4xl font-bold text-volt-300"><AnimatedNumber value={v} /></p><p className="mt-1 text-sm text-slate-400">{t}</p></Reveal>
          ))}
        </div>
      </section>

      <section id="designs" className="mx-auto max-w-6xl px-4 py-14">
        <Reveal><h2 className="text-center font-display text-3xl font-bold sm:text-4xl">تصاميم تخلّي الضيف <span className="text-volt-300">يحفظ الدعوة</span></h2></Reveal>
        <Reveal><p className="mx-auto mt-3 max-w-xl text-center text-slate-400">248 تصميم، منها 24 فاخر مرسوم بالكامل بفويل ذهبي متحرك: بوابة عشتار، تذهيب، كليم كردي، ليالي بغداد…</p></Reveal>
        <div className="mt-10 grid items-center gap-8 md:grid-cols-[1fr_380px]">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SHOWCASE.map((id, k) => {
              const d = designById(id);
              return (
                <button key={id} onClick={() => setI(k)} className={`overflow-hidden rounded-2xl border-2 p-2 transition ${i === k ? 'border-volt-400' : 'border-transparent opacity-70 hover:opacity-100'}`} style={{ background: `linear-gradient(160deg,${d.palette.bg[0]},${d.palette.bg[1]})` }}>
                  <InvitationCard inv={{ ...SAMPLE, design: id }} mode="mini" />
                </button>
              );
            })}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={SHOWCASE[i]} initial={{ opacity: 0, rotateY: -25, scale: 0.92 }} animate={{ opacity: 1, rotateY: 0, scale: 1 }} exit={{ opacity: 0, rotateY: 25 }} transition={{ duration: 0.6, ease }}>
              <InvitationCard inv={{ ...SAMPLE, design: SHOWCASE[i] }} mode="preview" />
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[[Users, 'عداد الحضور', 'كل ضيف يأكد ويكتب «ويّاي 3». تشوف العدد والأسماء والتهاني لحظة بلحظة.'],
            [Palette, '248 تصميم و163 نص', '24 تصميم فاخر مرسوم يدوياً + كلاسيك، قنطرة، شناشيل بغدادية… وتكدر تكتب نصك.'],
            [Music, 'موسيقى أو زفّتك', 'عود، قانون، دفوف، أو ارفع صوت الزفة الخاصة بيكم.'],
            [Languages, 'عربي · کوردی · English', 'لكل العراق، ولأهلنا برا.'],
            [MapPin, 'خريطة القاعة', 'زر واحد يوصل الضيف للقاعة بدون ما يتصل يسأل.'],
            [Printer, 'وتنطبع كمان', 'نسخة للطباعة عليها QR للكبار اللي يحبون الكارت.']].map(([I, t, d], k) => (
            <Reveal key={t} delay={k * 0.06}><motion.div whileHover={{ y: -6 }} className="card h-full"><I size={22} className="text-volt-300" /><p className="mt-3 font-display text-lg font-bold">{t}</p><p className="mt-1 text-sm leading-7 text-slate-400">{d}</p></motion.div></Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <Reveal><h2 className="text-center font-display text-3xl font-bold sm:text-4xl">أسعار <span className="text-volt-300">أرخص من كارت واحد بالمطبعة</span></h2></Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-4">
          {[
            { n: 'مجاني', p: 0, f: ['24 تصميم', 'تأكيد حضور حتى 20', 'شعار عزيمة'] },
            { n: 'مناسبة وحدة', p: 15000, f: ['كل الـ 248 تصميم', 'موسيقى وصور', 'تأكيد بلا حدود', 'رجال ونساء'] },
            { n: 'باقة العرس', p: 30000, was: 45000, hot: true, f: ['مشية + حنة + عرس', 'كل الميزات', 'روابط مرتبطة ببعض', 'توفير 15,000'] },
            { n: 'افتتاح', p: 25000, f: ['محل، مطعم، شركة', 'شعارك وصورك', 'كل الميزات'] },
          ].map((x, k) => (
            <Reveal key={x.n} delay={k * 0.08}>
              <motion.div whileHover={{ y: -8 }} className={`card relative h-full ${x.hot ? 'border-volt-400/60 bg-volt-400/[0.07] shadow-volt' : ''}`}>
                {x.hot && <span className="chip absolute -top-3 right-5 bg-gradient-to-l from-volt-300 to-volt-500 text-ink-950"><Crown size={12} /> الأكثر طلباً</span>}
                <p className="font-display text-lg font-bold">{x.n}</p>
                <p className="mt-3"><span className="font-display text-3xl font-bold num">{x.p ? x.p.toLocaleString('en') : '0'}</span> <span className="text-sm text-slate-400">د.ع</span></p>
                {x.was && <p className="text-xs text-slate-500 line-through num">{x.was.toLocaleString('en')}</p>}
                <ul className="mt-5 space-y-2 text-sm">{x.f.map((y) => <li key={y} className="flex items-center gap-2"><Check size={15} className="text-volt-300" /> {y}</li>)}</ul>
              </motion.div>
            </Reveal>
          ))}
        </div>
        <div className="mt-10 text-center"><Link to="/azima/register" className="btn-volt text-lg">ابدأ هسه <ArrowLeft size={18} /></Link></div>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-sm text-slate-500">عزيمة — صُنعت للعراق 🇮🇶</footer>
    </div>
  );
}
