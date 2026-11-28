import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Stethoscope, MapPin, Phone, Bell, BellRing, X, CheckCircle2, Radio, Clock } from 'lucide-react';
import { api } from '../../lib/api';
import { localPhone } from '../../lib/format';
import { useClinicStream, etaText } from '../../lib/useClinicStream';
import { Aurora, Skeleton, AnimatedNumber, useAsync, useToast, ease } from '../../ui';

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((t, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = [880, 1175, 1568][i]; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.2, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3);
    });
  } catch {}
}

// صفحة المريض: يتابع دوره مباشرة
export default function TicketPage() {
  const { token } = useParams();
  const ticket = useAsync(() => api(`/q/t/${token}`), [token]);
  const { state, live } = useClinicStream(ticket.data?.slug);
  const [notify, setNotify] = useState(typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const toast = useToast();
  const lastAlert = useRef('');

  const t = ticket.data;
  const n = t?.number;
  const ahead = state && n ? state.waiting.filter((x) => x < n).length : 0;
  const isCalled = state && state.current === n;
  const isWaiting = state && state.waiting.includes(n);
  const status = !t ? null : !t.isToday ? 'old' : isCalled ? 'called' : isWaiting ? (ahead <= 2 ? 'near' : 'waiting') : t.status === 'cancelled' ? 'cancelled' : state ? 'done' : 'waiting';
  const eta = state ? ahead * state.avgMinutes + (state.current ? state.avgMinutes / 2 : 0) : 0;

  // تنبيه صوتي + اهتزاز + إشعار عند اقتراب الدور
  useEffect(() => {
    if (status !== 'near' && status !== 'called') return;
    const key = `${status}-${ahead}`;
    if (lastAlert.current === key) return;
    lastAlert.current = key;
    beep();
    navigator.vibrate?.(status === 'called' ? [400, 200, 400, 200, 400] : [200, 100, 200]);
    if (notify && document.hidden) new Notification(status === 'called' ? 'دورك هسه! 🔔' : `باقي ${ahead} قبلك`, { body: state?.clinic.name, icon: '/icon-192.png' });
  }, [status, ahead]);

  const askNotify = async () => {
    if (typeof Notification === 'undefined') return toast('المتصفح ما يدعم الإشعارات — خلّي الصفحة مفتوحة', 'err');
    const p = await Notification.requestPermission();
    setNotify(p === 'granted');
    if (p === 'granted') { beep(); toast('راح ننبهك لما يقرب دورك 🔔'); }
  };
  const cancel = async () => {
    if (!confirm('متأكد تريد تلغي دورك؟')) return;
    try { await api(`/q/t/${token}/cancel`, { method: 'POST' }); ticket.reload(); toast('تم إلغاء الدور'); } catch (e) { toast(e.message, 'err'); }
  };

  if (ticket.error) return <Center><p className="card text-center">{ticket.error.message}</p></Center>;
  if (!t || !state) return <Center><Skeleton className="h-[30rem] w-full max-w-sm" /></Center>;

  const total = Math.max(ahead + 1, 1);
  const pct = status === 'called' ? 100 : Math.max(6, 100 - (ahead / Math.max(total + 3, 8)) * 100);
  const C = 2 * Math.PI * 110;
  const ringColor = status === 'called' ? '#34d3a6' : status === 'near' ? '#f5b81f' : '#38bdf8';

  return (
    <div className="mx-auto min-h-screen max-w-md px-4 pb-12 pt-6">
      <Aurora />
      <div className="mb-6 flex items-center justify-between">
        <Link to={`/c/${t.slug}`} className="flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-sky-400/15 text-sky-300"><Stethoscope size={20} /></div>
          <div><p className="font-display font-bold leading-tight">{state.clinic.name}</p><p className="text-xs text-slate-400">{state.clinic.doctor_name} · {state.clinic.specialty}</p></div>
        </Link>
        <span className={`chip ${live ? 'bg-mint-400/15 text-mint-300' : 'bg-white/5 text-slate-400'}`}><Radio size={12} className={live ? 'animate-pulse' : ''} /> {live ? 'مباشر' : 'تحديث'}</span>
      </div>

      {/* الحلقة الرئيسية */}
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease }} className="relative mx-auto grid h-72 w-72 place-items-center">
        {status === 'called' && [0, 1, 2].map((i) => (
          <motion.span key={i} className="absolute inset-0 rounded-full border-2 border-mint-400" initial={{ scale: 0.8, opacity: 0.8 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 2, repeat: Infinity, delay: i * 0.6 }} />
        ))}
        <motion.div className="absolute inset-8 rounded-full blur-3xl" animate={{ backgroundColor: ringColor + '33' }} />
        <svg viewBox="0 0 240 240" className="absolute inset-0 -rotate-90">
          <circle cx="120" cy="120" r="110" stroke="rgba(255,255,255,.07)" strokeWidth="10" fill="none" />
          <motion.circle cx="120" cy="120" r="110" stroke={ringColor} strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={C}
            animate={{ strokeDashoffset: C * (1 - pct / 100), stroke: ringColor }} transition={{ duration: 1.2, ease }} />
        </svg>
        <div className="text-center">
          <p className="text-sm text-slate-400">رقمك</p>
          <motion.p key={n} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display text-8xl font-bold leading-none num">{n}</motion.p>
          <p className="mt-2 text-sm text-slate-400">{t.name}</p>
        </div>
      </motion.div>

      {/* الحالة */}
      <AnimatePresence mode="wait">
        <motion.div key={status + ahead} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mt-6 text-center">
          {status === 'called' && <><p className="font-display text-3xl font-bold text-mint-300">دورك هسه! 🔔</p><p className="mt-1 text-slate-300">تفضل ادخل للطبيب</p></>}
          {status === 'near' && <><p className="font-display text-3xl font-bold text-volt-300">{ahead === 0 ? 'انت التالي!' : `باقي ${ahead} قبلك`}</p><p className="mt-1 text-slate-300">صير قريب من العيادة 🏃</p></>}
          {status === 'waiting' && <><p className="font-display text-3xl font-bold">قدامك <span className="text-sky-300 num"><AnimatedNumber value={ahead} /></span> مراجعين</p><p className="mt-1 flex items-center justify-center gap-1 text-slate-300"><Clock size={16} /> وقت الانتظار {etaText(eta)}</p></>}
          {status === 'done' && <><CheckCircle2 size={44} className="mx-auto text-mint-300" /><p className="mt-2 font-display text-2xl font-bold">انتهت مراجعتك</p><p className="text-slate-400">سلامتك 🌿</p></>}
          {status === 'cancelled' && <p className="font-display text-2xl font-bold text-rose-300">تم إلغاء هذا الدور</p>}
          {status === 'old' && <p className="font-display text-xl font-bold text-slate-300">هذا الرقم ليوم {t.day}</p>}
        </motion.div>
      </AnimatePresence>

      {/* أرقام */}
      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        <div className="card !p-3"><p className="text-xs text-slate-400">الحالي</p><p className="font-display text-2xl font-bold num">{state.current ?? '—'}</p></div>
        <div className="card !p-3"><p className="text-xs text-slate-400">ينتظرون</p><p className="font-display text-2xl font-bold num">{state.waiting.length}</p></div>
        <div className="card !p-3"><p className="text-xs text-slate-400">دقائق/مريض</p><p className="font-display text-2xl font-bold num">{Math.round(state.avgMinutes)}</p></div>
      </div>

      {(status === 'waiting' || status === 'near') && (
        <div className="mt-5 space-y-3">
          {!notify && <button onClick={askNotify} className="btn-primary w-full"><Bell size={18} /> نبّهني لما يقرب دوري</button>}
          {notify && <p className="flex items-center justify-center gap-2 rounded-2xl bg-mint-400/10 p-3 text-sm text-mint-200"><BellRing size={16} /> التنبيه مفعّل — خلّي الصفحة مفتوحة</p>}
          <button onClick={cancel} className="btn-ghost w-full text-sm text-rose-300"><X size={16} /> إلغاء الدور</button>
        </div>
      )}

      <div className="card mt-5 space-y-2 text-sm">
        {state.clinic.address && <p className="flex items-center gap-2 text-slate-300"><MapPin size={16} className="text-slate-500" /> {state.clinic.area} — {state.clinic.address}</p>}
        {state.clinic.phone && <a href={`tel:${localPhone(state.clinic.phone)}`} className="flex items-center gap-2 text-sky-300"><Phone size={16} /> اتصل بالعيادة</a>}
      </div>
      <p className="mt-6 text-center text-xs text-slate-600">بواسطة <Link to="/dawri" className="text-slate-400">دوري</Link> — لا تنتظر بالممر</p>
    </div>
  );
}

const Center = ({ children }) => <div className="grid min-h-screen place-items-center px-4"><Aurora />{children}</div>;
