import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Crown, Eye, Upload, Play, Square, ImagePlus, Trash2, Check, Sparkles, X } from 'lucide-react';
import { api } from '../../lib/api';
import { iqd } from '../../lib/format';
import { Logo, Aurora, Sheet, Field, Spinner, useAsync, useToast, ease } from '../../ui';
import InvitationCard from '../../azima/InvitationCard';
import { DESIGNS, PALETTES, STYLES, LUX, designById } from '../../azima/designs';
import { KINDS, HEADERS, textsFor, fieldsFor, fill } from '../../azima/texts';
import { MUSIC, playMusic } from '../../azima/music';
import { NAME_FONTS } from '../../azima/fonts';

const TYPES = [
  { type: 'bundle', title: 'باقة العرس', sub: 'مشية + حنة + عرس', kinds: ['mashya', 'henna', 'wedding'], icon: '💍', hot: true },
  { type: 'single', title: 'مناسبة وحدة', sub: 'زفاف، حنة، مشية، خطوبة، تخرج، عيد ميلاد، عقيقة…', icon: '💌' },
  { type: 'business', title: 'افتتاح', sub: 'محل، مطعم، شركة، عيادة', kinds: ['opening'], icon: '🎊' },
];
const SINGLE_KINDS = ['wedding', 'henna', 'mashya', 'engagement', 'graduation', 'birthday', 'aqiqa', 'other'];
const STEPS = ['المناسبة', 'اللغة والحضور', 'التصميم', 'النص', 'التفاصيل', 'الإضافات', 'المعاينة'];
const EVENT_FIELDS = [['date', 'التاريخ', 'date'], ['time', 'الوقت', 'time'], ['venue', 'القاعة / المكان', 'text'], ['address', 'العنوان', 'text'], ['map', 'رابط الموقع من خرائط Google (اختياري)', 'url'], ['note', 'ملاحظة (مثلاً: جنة الأطفال منازلهم)', 'text']];
const AUD_LABEL = { all: 'الكل', men: 'الرجال', women: 'النساء' };

const initial = {
  type: 'bundle', kind: 'wedding', split: false, lang: 'ar', design: 'p0-s0-o0', header: 'bism',
  texts: {}, custom: {}, fields: {}, ev: {}, photo_url: null, music: '', rsvp: true,
};
const kindsOf = (s) => TYPES.find((t) => t.type === s.type)?.kinds || [s.kind];
const audiencesOf = (s) => (s.split ? ['men', 'women'] : ['all']);

// بناء قائمة الدعوات من حالة المحرر
function buildEvents(s) {
  return kindsOf(s).flatMap((kind) => audiencesOf(s).map((aud) => ({
    kind, audience: aud, lang: s.lang, design: s.design, header: s.header || null,
    text_id: s.custom[kind] ? null : s.texts[kind] || textsFor(kind, s.lang)[0]?.id,
    custom_text: s.custom[kind] || null,
    fields: { ...s.fields, ...(s.ev[kind]?.[aud] || s.ev[kind]?.all || {}) },
    photo_url: s.photo_url, music: s.music || null, rsvp: s.rsvp,
  })));
}
const previewOf = (s, kind, aud) => ({ ...buildEvents(s).find((e) => e.kind === kind && e.audience === aud) || buildEvents(s)[0], slug: 'preview' });

async function fileToDataUrl(file, maxSide = 1000) {
  const raw = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
  if (!file.type.startsWith('image/')) return raw;
  const img = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = raw; });
  const k = Math.min(1, maxSide / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}

export default function AzimaBuilder() {
  const { id } = useParams(); // في وضع التعديل: id = رقم الدعوة
  const editing = !!id;
  const [s, setS] = useState(initial);
  const [step, setStep] = useState(editing ? 2 : 0);
  const [loaded, setLoaded] = useState(!editing);
  const [pv, setPv] = useState({ kind: null, aud: null });
  const [mobilePreview, setMobilePreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const meta = useAsync(() => api('/az/meta'), []);
  const nav = useNavigate();
  const toast = useToast();
  const set = (patch) => setS((x) => ({ ...x, ...patch }));

  // تحميل دعوة موجودة للتعديل
  useEffect(() => {
    if (!editing) return;
    api('/az/packages').then((pkgs) => {
      const e = pkgs.flatMap((p) => p.events.map((ev) => ({ ...ev, ptype: p.type }))).find((ev) => String(ev.id) === id);
      if (!e) { toast('الدعوة غير موجودة', 'err'); return nav('/azima/app'); }
      const { date, time, venue, address, map, note, ...rest } = e.fields;
      setS({
        ...initial, type: 'single', kind: e.kind, lang: e.lang, design: e.design, header: e.header || '', split: false,
        texts: { [e.kind]: e.text_id }, custom: { [e.kind]: e.custom_text || '' }, fields: rest,
        ev: { [e.kind]: { all: { date, time, venue, address, map, note } } }, photo_url: e.photo_url, music: e.music || '', rsvp: !!e.rsvp, audience: e.audience,
      });
      setLoaded(true);
    });
  }, [id]);

  const kinds = kindsOf(s);
  const auds = audiencesOf(s);
  const curKind = pv.kind && kinds.includes(pv.kind) ? pv.kind : kinds[kinds.length - 1];
  const curAud = pv.aud && auds.includes(pv.aud) ? pv.aud : auds[0];
  const preview = useMemo(() => {
    const p = previewOf(s, curKind, curAud);
    if (editing) p.audience = s.audience || 'all';
    return p;
  }, [s, curKind, curAud]);
  const d = designById(s.design);
  const premium = !d.free || !!s.music || !!s.photo_url;
  const price = meta.data?.prices[s.type]?.price;

  const save = async () => {
    setBusy(true);
    try {
      if (editing) {
        const [ev] = buildEvents(s);
        await api(`/az/events/${id}`, { method: 'PUT', body: { ...ev, audience: s.audience } });
        toast('تم حفظ التعديلات ✨');
      } else {
        const title = s.fields.groom ? `${s.fields.groom}${s.fields.bride ? ' و ' + s.fields.bride : ''}` : s.fields.business || s.fields.name || KINDS[kinds[0]].ar;
        await api('/az/packages', { method: 'POST', body: { type: s.type, title, events: buildEvents(s) } });
        toast('انحفظت دعوتك 🎉');
      }
      nav('/azima/app');
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };

  if (!loaded) return <div className="grid min-h-screen place-items-center"><Spinner className="!h-8 !w-8 text-volt-300" /></div>;

  const previewPane = (
    <div>
      {(kinds.length > 1 || auds.length > 1) && (
        <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
          {kinds.flatMap((k) => auds.map((a) => (
            <button key={k + a} onClick={() => setPv({ kind: k, aud: a })} className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${curKind === k && curAud === a ? 'bg-volt-400 text-ink-950' : 'glass'}`}>
              {KINDS[k].icon} {KINDS[k].ar}{a !== 'all' ? ` · ${AUD_LABEL[a]}` : ''}
            </button>
          )))}
        </div>
      )}
      <div className="max-h-[78vh] overflow-y-auto rounded-3xl"><InvitationCard key={s.design + curKind + curAud} inv={preview} mode="preview" /></div>
    </div>
  );

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 pb-28">
      <Aurora />
      <header className="flex items-center justify-between py-4">
        <Link to="/azima/app" className="flex items-center gap-2"><Logo withText={false} /><span className="font-display text-xl font-bold">عزيمة</span></Link>
        <div className="flex items-center gap-2">
          <button onClick={() => setMobilePreview(true)} className="btn-ghost !px-3 !py-2 text-sm lg:hidden"><Eye size={16} /> معاينة</button>
          <Link to="/azima/app" className="grid h-10 w-10 place-items-center rounded-2xl bg-white/5" aria-label="إغلاق"><X size={18} /></Link>
        </div>
      </header>

      {/* شريط الخطوات */}
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto">
        {STEPS.map((t, i) => (editing && i < 2 ? null : (
          <button key={t} onClick={() => setStep(i)} className={`relative shrink-0 rounded-full px-4 py-2 text-sm ${step === i ? 'text-ink-950' : i < step ? 'text-volt-200 glass' : 'text-slate-400 glass'}`}>
            {step === i && <motion.span layoutId="azstep" className="absolute inset-0 -z-10 rounded-full bg-gradient-to-l from-volt-300 to-volt-500" />}
            <span className="num">{i + 1}.</span> {t}
          </button>
        )))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_440px]">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.35, ease }}>
            {step === 0 && <StepOccasion s={s} set={set} prices={meta.data?.prices} />}
            {step === 1 && <StepLang s={s} set={set} />}
            {step === 2 && <StepDesign s={s} set={set} sample={preview} />}
            {step === 3 && <StepText s={s} set={set} kinds={kinds} />}
            {step === 4 && <StepDetails s={s} set={set} kinds={kinds} auds={auds} />}
            {step === 5 && <StepExtras s={s} set={set} />}
            {step === 6 && <StepReview s={s} premium={premium} price={price} prices={meta.data?.prices} free={meta.data?.freeRsvpLimit} editing={editing} />}
          </motion.div>
        </AnimatePresence>
        <aside className="hidden lg:block"><div className="sticky top-4">{previewPane}</div></aside>
      </div>

      {/* أزرار التنقل */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/5 bg-ink-950/85 backdrop-blur-xl safe-b">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 pt-3">
          {step > (editing ? 2 : 0) && <button onClick={() => setStep(step - 1)} className="btn-ghost"><ArrowRight size={18} /> السابق</button>}
          <div className="flex-1 text-center text-xs text-slate-400">{premium ? <span className="text-volt-300"><Crown size={13} className="inline" /> مميز — {price ? iqd(price) : ''}</span> : 'مجاني حالياً'}</div>
          {step < STEPS.length - 1
            ? <button onClick={() => setStep(step + 1)} className="btn-volt">التالي <ArrowLeft size={18} /></button>
            : <button onClick={save} disabled={busy} className="btn-volt">{busy ? <Spinner /> : <><Check size={18} /> {editing ? 'حفظ التعديلات' : 'احفظ الدعوة'}</>}</button>}
        </div>
      </div>

      <Sheet open={mobilePreview} onClose={() => setMobilePreview(false)} title="معاينة" wide>{previewPane}</Sheet>
    </div>
  );
}

const H = ({ t, sub }) => <div className="mb-5"><h2 className="font-display text-2xl font-bold">{t}</h2>{sub && <p className="mt-1 text-sm text-slate-400">{sub}</p>}</div>;

function StepOccasion({ s, set, prices }) {
  return (
    <div>
      <H t="شنو المناسبة؟" sub="الباقة أرخص من شراء كل دعوة لوحدها" />
      <div className="grid gap-3 sm:grid-cols-3">
        {TYPES.map((t) => (
          <motion.button key={t.type} whileTap={{ scale: 0.97 }} whileHover={{ y: -4 }} onClick={() => set({ type: t.type })}
            className={`card relative text-right ${s.type === t.type ? '!border-volt-400 !bg-volt-400/10' : ''}`}>
            {t.hot && <span className="chip absolute -top-2.5 left-4 bg-gradient-to-l from-volt-300 to-volt-500 text-ink-950">توفير</span>}
            <p className="text-3xl">{t.icon}</p>
            <p className="mt-2 font-display text-lg font-bold">{t.title}</p>
            <p className="text-xs leading-5 text-slate-400">{t.sub}</p>
            {prices && <p className="mt-3 font-display font-bold num text-volt-300">{iqd(prices[t.type].price)} {prices[t.type].was && <span className="text-xs text-slate-500 line-through">{iqd(prices[t.type].was)}</span>}</p>}
          </motion.button>
        ))}
      </div>
      {s.type === 'single' && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-6">
          <p className="label">نوع المناسبة</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SINGLE_KINDS.map((k) => (
              <button key={k} onClick={() => set({ kind: k })} className={`rounded-2xl border p-3 text-sm transition ${s.kind === k ? 'border-volt-400 bg-volt-400/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'}`}>
                <span className="text-xl">{KINDS[k].icon}</span><br />{KINDS[k].ar}
              </button>
            ))}
          </div>
        </motion.div>
      )}
      <p className="mt-6 rounded-2xl bg-white/5 p-4 text-sm leading-7 text-slate-300">✨ <b>مجاناً:</b> 24 تصميم، وتأكيد حضور حتى 20 ضيف. <b className="text-volt-300">المميز:</b> كل الـ 248 تصميم (منها 24 فاخر)، موسيقى، صور، وتأكيدات بلا حدود.</p>
    </div>
  );
}

function StepLang({ s, set }) {
  return (
    <div>
      <H t="اللغة والحضور" />
      <p className="label">لغة الدعوة</p>
      <div className="grid grid-cols-3 gap-3">
        {[['ar', 'العربية', 'ع'], ['ku', 'کوردی', 'ک'], ['en', 'English', 'En']].map(([k, t, l]) => (
          <button key={k} onClick={() => set({ lang: k, texts: {}, header: k === 'en' ? 'together' : k === 'ku' ? '' : 'bism' })} className={`card text-center ${s.lang === k ? '!border-volt-400 !bg-volt-400/10' : ''}`}>
            <p className="font-display text-3xl font-bold text-volt-300">{l}</p><p className="mt-1">{t}</p>
          </button>
        ))}
      </div>
      <p className="label mt-8">منو المدعوين؟</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <button onClick={() => set({ split: false })} className={`card text-right ${!s.split ? '!border-volt-400 !bg-volt-400/10' : ''}`}>
          <p className="text-2xl">👨‍👩‍👧‍👦</p><p className="mt-2 font-bold">دعوة وحدة للكل</p><p className="text-xs text-slate-400">رابط واحد لكل الضيوف</p>
        </button>
        <button onClick={() => set({ split: true })} className={`card text-right ${s.split ? '!border-volt-400 !bg-volt-400/10' : ''}`}>
          <p className="text-2xl">🧔 | 🧕</p><p className="mt-2 font-bold">رجال ونساء منفصلين</p><p className="text-xs text-slate-400">رابطين، وكل وحدة بوقتها ومكانها وعداد حضورها</p>
        </button>
      </div>
    </div>
  );
}

function StepDesign({ s, set, sample }) {
  const [pf, setPf] = useState(null);
  const [sf, setSf] = useState(null);
  const [freeOnly, setFreeOnly] = useState(false);
  const [limit, setLimit] = useState(24);
  const [lux, setLux] = useState(() => /^lux-/.test(s.design || ''));
  const list = DESIGNS.filter((d) => (pf === null || d.p === pf) && (sf === null || d.s === sf) && (!freeOnly || d.free));
  return (
    <div>
      <H t="اختار التصميم" sub={`${DESIGNS.length + LUX.length} تصميم — منها ${LUX.length} فاخر مرسوم يدوياً`} />
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-white/5 p-1.5">
        <button onClick={() => setLux(true)} className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition ${lux ? 'text-ink-950 shadow-volt' : 'text-volt-200'}`} style={lux ? { background: 'linear-gradient(115deg,#b8902f,#f6e3a0,#c79a3a,#fff4c8,#a07726)' } : undefined}>
          <Crown size={15} /> المجموعة الفاخرة ({LUX.length})
        </button>
        <button onClick={() => setLux(false)} className={`rounded-xl py-2.5 text-sm font-semibold transition ${!lux ? 'bg-white text-ink-950' : 'text-slate-300'}`}>كل التصاميم ({DESIGNS.length})</button>
      </div>
      {lux ? (
        <>
          <p className="mb-4 text-sm text-slate-400">كل تصميم مرسوم بالكامل بزخارف فويل ذهبي متحركة — بوابة عشتار، تذهيب، قصر الحمراء، كليم كردي، والمزيد.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {LUX.map((d) => (
              <button key={d.id} onClick={() => set({ design: d.id })} className={`group relative overflow-hidden rounded-2xl border-2 text-right transition ${s.design === d.id ? 'border-volt-400 shadow-volt' : 'border-transparent hover:border-volt-400/40'}`}>
                <div className="pointer-events-none" style={{ background: `linear-gradient(160deg, ${d.palette.bg[0]}, ${d.palette.bg[1]})`, padding: 8 }}>
                  <InvitationCard inv={{ ...sample, design: d.id, photo_url: null }} mode="mini" />
                </div>
                <div className="flex items-center justify-between bg-ink-900 px-2.5 py-1.5 text-[11px]">
                  <span className="truncate">{d.name}</span>
                  <span className="shrink-0 rounded-full px-1.5 text-[10px] font-bold text-ink-950" style={{ background: 'linear-gradient(115deg,#b8902f,#f6e3a0,#c79a3a)' }}>فاخر</span>
                </div>
                {s.design === d.id && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-volt-400 text-ink-950"><Check size={14} /></span>}
              </button>
            ))}
          </div>
        </>
      ) : (<>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button onClick={() => setPf(null)} className={`rounded-full px-3 py-1.5 text-xs ${pf === null ? 'bg-white text-ink-950' : 'glass'}`}>كل الألوان</button>
        {PALETTES.map((p, i) => (
          <button key={p.name} onClick={() => { setPf(i); setLimit(24); }} title={p.name} aria-label={p.name}
            className={`h-8 w-8 rounded-full border-2 transition ${pf === i ? 'scale-110 border-white' : 'border-transparent'}`} style={{ background: `linear-gradient(135deg, ${p.bg[1]}, ${p.accent})` }} />
        ))}
      </div>
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
        <button onClick={() => setSf(null)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${sf === null ? 'bg-white text-ink-950' : 'glass'}`}>كل الأنماط</button>
        {STYLES.map((st, i) => <button key={st.name} onClick={() => { setSf(i); setLimit(24); }} className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${sf === i ? 'bg-white text-ink-950' : 'glass'}`}>{st.name}</button>)}
        <button onClick={() => setFreeOnly(!freeOnly)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${freeOnly ? 'bg-mint-400 text-ink-950' : 'glass'}`}>المجانية فقط</button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {list.slice(0, limit).map((d) => (
          <button key={d.id} onClick={() => set({ design: d.id })} className={`group relative overflow-hidden rounded-2xl border-2 text-right transition ${s.design === d.id ? 'border-volt-400 shadow-volt' : 'border-transparent hover:border-white/20'}`}>
            <div className="pointer-events-none origin-top" style={{ background: `linear-gradient(160deg, ${PALETTES[d.p].bg[0]}, ${PALETTES[d.p].bg[1]})`, padding: 8 }}>
              <InvitationCard inv={{ ...sample, design: d.id, photo_url: null }} mode="mini" />
            </div>
            <div className="flex items-center justify-between bg-ink-900 px-2.5 py-1.5 text-[11px]">
              <span className="truncate">{d.name}</span>
              {d.free ? <span className="text-mint-300">مجاني</span> : <Crown size={12} className="shrink-0 text-volt-300" />}
            </div>
            <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[10px] text-white">{d.opening}</span>
            {s.design === d.id && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-volt-400 text-ink-950"><Check size={14} /></span>}
          </button>
        ))}
      </div>
      {limit < list.length && <button onClick={() => setLimit(limit + 24)} className="btn-ghost mx-auto mt-5 flex">عرض المزيد ({list.length - limit})</button>}
      </>)}
    </div>
  );
}

function StepText({ s, set, kinds }) {
  return (
    <div>
      <H t="نص الدعوة" sub="اختار من النصوص الجاهزة أو اكتب نصك — الأسماء تنملي تلقائياً" />
      <p className="label">خط الأسماء</p>
      <div className="mb-7 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
        {NAME_FONTS.map((nf) => {
          const sample = [s.fields.groom, s.fields.bride].filter(Boolean).join(' و ') || s.fields.business || s.fields.name || 'علي و زهراء';
          const on = (s.fields.font || '') === nf.id;
          return (
            <button key={nf.id || 'auto'} onClick={() => set({ fields: { ...s.fields, font: nf.id } })}
              className={`rounded-2xl border p-3 text-center transition ${on ? 'border-volt-400 bg-volt-400/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'}`}>
              <p className="truncate text-volt-200" style={{ fontFamily: nf.css || '"Aref Ruqaa", serif', fontSize: `${1.55 * (nf.k || 1)}rem`, lineHeight: nf.lh || 1.4 }}>{nf.id ? sample : '✦'}</p>
              <p className="mt-1 text-xs text-slate-400">{nf.name}</p>
            </button>
          );
        })}
      </div>
      <p className="label">الافتتاحية</p>
      <div className="mb-6 flex flex-wrap gap-2">
        {(HEADERS[s.lang] || HEADERS.ar).map(([k, t]) => (
          <button key={k} onClick={() => set({ header: k })} className={`max-w-full rounded-2xl border px-3 py-2 text-sm ${s.header === k ? 'border-volt-400 bg-volt-400/10' : 'border-white/10'}`} style={{ fontFamily: '"Amiri", serif' }}>{t}</button>
        ))}
      </div>
      {kinds.map((kind) => {
        const list = textsFor(kind, s.lang);
        const chosen = s.texts[kind] || list[0]?.id;
        const custom = s.custom[kind];
        return (
          <div key={kind} className="mb-8">
            <p className="mb-3 font-display text-lg font-bold">{KINDS[kind].icon} {KINDS[kind].ar} <span className="text-sm font-normal text-slate-500">({list.length} نص)</span></p>
            <div className="grid gap-3 sm:grid-cols-2">
              {list.map((t) => (
                <button key={t.id} onClick={() => set({ texts: { ...s.texts, [kind]: t.id }, custom: { ...s.custom, [kind]: '' } })}
                  className={`rounded-2xl border p-4 text-right transition ${!custom && chosen === t.id ? 'border-volt-400 bg-volt-400/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'}`}>
                  <span className="chip mb-2 bg-white/10 text-slate-300">{t.tone}</span>
                  <p className="whitespace-pre-line text-sm leading-7" dir={s.lang === 'en' ? 'ltr' : 'rtl'} style={{ fontFamily: '"Amiri", serif' }}>{fill(t.body, { ...s.fields, groom: s.fields.groom || 'العريس', bride: s.fields.bride || 'العروس' })}</p>
                </button>
              ))}
            </div>
            <details className="mt-3" open={!!custom}>
              <summary className="cursor-pointer text-sm text-volt-300">✍️ اكتب نصك الخاص</summary>
              <textarea className="input mt-2 h-36" dir={s.lang === 'en' ? 'ltr' : 'rtl'} value={custom || ''} onChange={(e) => set({ custom: { ...s.custom, [kind]: e.target.value } })}
                placeholder={'مثلاً:\nيتشرف {groom_father}\nبدعوتكم لحضور زفاف {groom} على {bride}'} />
              <p className="mt-1 text-xs text-slate-500">تكدر تستخدم: {fieldsFor(kind).map(([k]) => `{${k}}`).join(' ')}</p>
            </details>
          </div>
        );
      })}
    </div>
  );
}

function StepDetails({ s, set, kinds, auds }) {
  const fields = useMemo(() => {
    const seen = new Map();
    kinds.forEach((k) => fieldsFor(k).forEach(([key, label]) => seen.set(key, label)));
    return [...seen];
  }, [kinds]);
  const setEv = (kind, aud, key, val) => set({ ev: { ...s.ev, [kind]: { ...(s.ev[kind] || {}), [aud]: { ...(s.ev[kind]?.[aud] || {}), [key]: val } } } });
  return (
    <div>
      <H t="التفاصيل" sub="الأسماء مرة وحدة — والموعد والمكان لكل مناسبة" />
      <div className="card grid gap-3 sm:grid-cols-2">
        {fields.map(([k, label]) => <Field key={k} label={label}><input className="input" dir={s.lang === 'en' ? 'ltr' : 'rtl'} value={s.fields[k] || ''} onChange={(e) => set({ fields: { ...s.fields, [k]: e.target.value } })} /></Field>)}
      </div>
      {kinds.map((kind) => auds.map((aud) => (
        <div key={kind + aud} className="card mt-4">
          <p className="mb-3 font-display font-bold">{KINDS[kind].icon} {KINDS[kind].ar}{aud !== 'all' && <span className="chip mr-2 bg-volt-400/15 text-volt-300">{AUD_LABEL[aud]}</span>}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {EVENT_FIELDS.map(([k, label, type]) => (
              <Field key={k} label={label}>
                <input className={`input ${type === 'date' || type === 'time' ? '[color-scheme:dark]' : ''}`} type={type} dir={type === 'url' ? 'ltr' : undefined} value={s.ev[kind]?.[aud]?.[k] || ''} onChange={(e) => setEv(kind, aud, k, e.target.value)} />
              </Field>
            ))}
          </div>
        </div>
      )))}
    </div>
  );
}

function StepExtras({ s, set }) {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const [playing, setPlaying] = useState(null);
  const player = useRef(null);
  useEffect(() => () => player.current?.stop(), []);
  const upload = async (file, kind) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) return toast('الملف أكبر من 8 ميغا', 'err');
    setBusy(kind);
    try {
      const data = await fileToDataUrl(file);
      const r = await api('/az/upload', { method: 'POST', body: { data } });
      set(kind === 'photo' ? { photo_url: r.url } : { music: r.url });
      toast('تم الرفع ✅');
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(''); }
  };
  const preview = (m) => {
    player.current?.stop();
    if (playing === m) { setPlaying(null); return; }
    player.current = playMusic(m); setPlaying(m);
    setTimeout(() => { if (player.current) { player.current.stop(); setPlaying(null); } }, 9000);
  };
  return (
    <div>
      <H t="الإضافات" sub="كلها اختيارية" />
      <div className="card">
        <p className="mb-3 flex items-center gap-2 font-display font-bold"><ImagePlus size={18} className="text-volt-300" /> صورة (اختيارية) <Crown size={14} className="text-volt-300" /></p>
        {s.photo_url ? (
          <div className="flex items-center gap-4">
            <img src={s.photo_url} alt="" className="h-20 w-20 rounded-full object-cover" />
            <button onClick={() => set({ photo_url: null })} className="btn-ghost !py-2 text-sm text-rose-300"><Trash2 size={15} /> إزالة</button>
          </div>
        ) : (
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/15 p-6 text-sm text-slate-400 hover:bg-white/5">
            {busy === 'photo' ? <Spinner /> : <><Upload size={18} /> ارفع صورة العرسان أو الشعار</>}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files[0], 'photo')} />
          </label>
        )}
      </div>
      <div className="card mt-4">
        <p className="mb-3 font-display font-bold">🎵 الموسيقى <Crown size={14} className="inline text-volt-300" /></p>
        <div className="grid gap-2 sm:grid-cols-2">
          {MUSIC.map(([k, t]) => (
            <div key={k} className={`flex items-center gap-2 rounded-2xl border p-3 ${s.music === k ? 'border-volt-400 bg-volt-400/10' : 'border-white/10'}`}>
              <button onClick={() => set({ music: k })} className="flex-1 text-right text-sm">{t}</button>
              {k && <button onClick={() => preview(k)} className="grid h-8 w-8 place-items-center rounded-full bg-white/10" aria-label="تجربة">{playing === k ? <Square size={13} /> : <Play size={13} />}</button>}
            </div>
          ))}
        </div>
        <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/15 p-4 text-sm text-slate-400 hover:bg-white/5">
          {busy === 'music' ? <Spinner /> : <><Upload size={18} /> {s.music?.startsWith('/uploads/') ? '✅ تم رفع صوتك — اضغط للتبديل' : 'أو ارفع صوت أو زفة خاصة بيك (MP3)'}</>}
          <input type="file" accept="audio/*" className="hidden" onChange={(e) => upload(e.target.files[0], 'music')} />
        </label>
      </div>
      <div className="card mt-4">
        <label className="flex items-center justify-between">
          <span><b className="font-display">تأكيد الحضور</b><br /><span className="text-sm text-slate-400">الضيف يأكد ويكتب عدد اللي جايين — وانت تشوف العداد بحسابك</span></span>
          <input type="checkbox" className="h-6 w-6 accent-amber-400" checked={s.rsvp} onChange={(e) => set({ rsvp: e.target.checked })} />
        </label>
      </div>
    </div>
  );
}

function StepReview({ s, premium, price, prices, free, editing }) {
  const kinds = kindsOf(s);
  return (
    <div>
      <H t="كلشي جاهز ✨" sub="راجع الدعوة بالمعاينة، وبعدين احفظها" />
      <div className="card space-y-3">
        <Row k="المناسبات" v={kinds.map((k) => KINDS[k].ar).join(' + ')} />
        <Row k="الحضور" v={s.split ? 'رجال ونساء — دعوتين منفصلتين' : 'دعوة وحدة للكل'} />
        <Row k="اللغة" v={{ ar: 'العربية', en: 'English', ku: 'کوردی' }[s.lang]} />
        <Row k="التصميم" v={`${designById(s.design).palette.name} · ${designById(s.design).style.name}`} />
        <Row k="الموسيقى" v={MUSIC.find(([k]) => k === s.music)?.[1] || (s.music ? 'صوت خاص' : 'بدون')} />
        <Row k="عدد الروابط" v={`${kinds.length * (s.split ? 2 : 1)} رابط`} />
      </div>
      {!editing && (
        <div className={`card mt-4 ${premium ? 'border-volt-400/40 bg-volt-400/5' : 'border-mint-400/30 bg-mint-400/5'}`}>
          {premium ? (
            <>
              <p className="flex items-center gap-2 font-display text-lg font-bold text-volt-300"><Crown size={18} /> دعوة مميزة — {iqd(price)}</p>
              {prices?.[s.type]?.was && <p className="text-sm text-slate-400">بدل <span className="line-through">{iqd(prices[s.type].was)}</span> لو تشتريها منفصلة</p>}
              <p className="mt-2 text-sm text-slate-300">تحفظها هسه وتدفع من حسابك بزين كاش أو FIB حتى تتفعّل الروابط.</p>
            </>
          ) : (
            <>
              <p className="flex items-center gap-2 font-display text-lg font-bold text-mint-300"><Sparkles size={18} /> مجانية</p>
              <p className="mt-1 text-sm text-slate-300">تأكيد حضور حتى {free} ضيف. تكدر ترقّيها بأي وقت.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
const Row = ({ k, v }) => <div className="flex justify-between gap-3 text-sm"><span className="text-slate-400">{k}</span><span className="text-left font-semibold">{v}</span></div>;
