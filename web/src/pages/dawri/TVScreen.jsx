import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import { Volume2, Maximize } from 'lucide-react';
import { useClinicStream } from '../../lib/useClinicStream';

function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [[659, 0], [523, 0.45]].forEach(([f, t]) => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.35, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.9);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.9);
    });
  } catch {}
}

// شاشة صالة الانتظار — تُفتح على تلفزيون العيادة
export default function TVScreen() {
  const { slug } = useParams();
  const { state } = useClinicStream(slug);
  const [sound, setSound] = useState(false);
  const [qr, setQr] = useState('');
  const [clock, setClock] = useState(new Date());
  const prev = useRef(null);
  useEffect(() => { QRCode.toDataURL(`${location.origin}/c/${slug}`, { margin: 1, width: 300 }).then(setQr); }, [slug]);
  useEffect(() => { const t = setInterval(() => setClock(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!state) return;
    if (prev.current !== null && state.current !== prev.current && state.current && sound) chime();
    prev.current = state.current;
  }, [state?.current]);

  if (!state) return <div className="min-h-screen bg-ink-950" />;
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-ink-950 p-8 text-white">
      <motion.div className="absolute -right-40 -top-40 h-[40rem] w-[40rem] rounded-full bg-sky-500/20 blur-[140px]" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 10, repeat: Infinity }} />
      <motion.div className="absolute -bottom-40 -left-40 h-[36rem] w-[36rem] rounded-full bg-mint-500/15 blur-[140px]" animate={{ scale: [1.1, 1, 1.1] }} transition={{ duration: 12, repeat: Infinity }} />
      <header className="relative flex items-center justify-between">
        <div><p className="font-display text-4xl font-bold">{state.clinic.doctor_name}</p><p className="text-xl text-slate-400">{state.clinic.specialty}</p></div>
        <div className="flex items-center gap-3">
          {!sound && <button onClick={() => { setSound(true); chime(); }} className="btn-ghost"><Volume2 size={20} /> تشغيل الصوت</button>}
          <button onClick={() => document.documentElement.requestFullscreen?.()} className="btn-ghost" aria-label="ملء الشاشة"><Maximize size={20} /></button>
          <p className="font-display text-5xl font-bold num">{clock.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
      </header>

      <main className="relative grid flex-1 grid-cols-3 items-center gap-10">
        <div className="col-span-2 text-center">
          <p className="text-4xl text-slate-300">الدور الحالي</p>
          <div className="relative mt-4 h-[22rem]">
            <AnimatePresence mode="popLayout">
              <motion.p key={state.current ?? 'none'} initial={{ rotateX: -90, opacity: 0, y: 80 }} animate={{ rotateX: 0, opacity: 1, y: 0 }} exit={{ rotateX: 90, opacity: 0, y: -80 }}
                transition={{ type: 'spring', stiffness: 120, damping: 14 }}
                className="absolute inset-0 font-display text-[18rem] font-bold leading-none text-transparent bg-clip-text bg-gradient-to-b from-white to-sky-300 num" style={{ textShadow: '0 0 80px rgba(56,189,248,.35)' }}>
                {state.current ?? '—'}
              </motion.p>
            </AnimatePresence>
          </div>
          <p className="text-2xl text-slate-400">{state.isOpen ? `ينتظرون: ${state.waiting.length}` : 'العيادة مغلقة حالياً'}</p>
        </div>
        <div className="space-y-6">
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-6">
            <p className="mb-4 text-2xl text-slate-300">التالي</p>
            <div className="space-y-3">
              <AnimatePresence>
                {state.waiting.slice(0, 5).map((n, i) => (
                  <motion.div layout key={n} initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.8 }}
                    className={`flex items-center justify-between rounded-2xl px-5 py-3 ${i === 0 ? 'bg-volt-400/15 text-volt-200' : 'bg-white/5'}`}>
                    <span className="text-xl">{i === 0 ? 'استعد' : `بعد ${i + 1}`}</span><span className="font-display text-4xl font-bold num">{n}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!state.waiting.length && <p className="text-xl text-slate-500">ماكو أحد بالانتظار</p>}
            </div>
          </div>
          {qr && (
            <div className="flex items-center gap-4 rounded-[2rem] border border-white/10 bg-white/[0.04] p-4">
              <img src={qr} alt="QR" className="h-28 w-28 rounded-xl bg-white p-1" />
              <p className="text-lg leading-8 text-slate-300">امسح وتابع دورك<br />من موبايلك 📱</p>
            </div>
          )}
        </div>
      </main>
      <footer className="relative text-center text-slate-600">دوري — لا تنتظر بالممر</footer>
    </div>
  );
}
