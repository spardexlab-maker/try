import { createContext, useContext, useEffect, useRef, useState, useCallback, useId } from 'react';
import { motion, AnimatePresence, animate, useInView } from 'framer-motion';
import { X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export const ease = [0.22, 1, 0.36, 1];

export function Logo({ size = 36, withText = true }) {
  const gid = 'lg' + useId().replace(/:/g, '');
  return (
    <div className="flex items-center gap-2.5">
      <motion.div
        initial={{ rotate: -20, scale: 0.6, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease }}
        className="relative grid place-items-center rounded-xl bg-ink-800 border border-white/10" style={{ width: size, height: size }}>
        <svg viewBox="0 0 64 64" width={size * 0.72} height={size * 0.72}>
          <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#34d3a6" /><stop offset="1" stopColor="#f5b81f" /></linearGradient></defs>
          <motion.path d="M36 4 14 38h14l-4 22 26-36H36l4-20z" fill={`url(#${gid})`}
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }} />
        </svg>
        <span className="absolute inset-0 rounded-xl shadow-glow opacity-60" />
      </motion.div>
      {withText && <span className="font-display text-2xl font-bold tracking-tight">وصل</span>}
    </div>
  );
}

export function AnimatedNumber({ value, format = (v) => Math.round(v).toLocaleString('en-US'), className = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const prev = useRef(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(prev.current, Number(value) || 0, {
      duration: 1.2, ease,
      onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v); },
    });
    prev.current = Number(value) || 0;
    return () => c.stop();
  }, [value, inView]);
  return <span ref={ref} className={`num ${className}`}>{format(0)}</span>;
}

export function Reveal({ children, delay = 0, y = 24, className = '' }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.7, delay, ease }}>
      {children}
    </motion.div>
  );
}

export function Stat({ icon: Icon, label, value, sub, tone = 'mint', format, delay = 0 }) {
  const tones = { mint: 'from-mint-400/20 text-mint-300', volt: 'from-volt-400/20 text-volt-300', rose: 'from-rose-400/20 text-rose-300', sky: 'from-sky-400/20 text-sky-300' };
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.6, ease }}
      whileHover={{ y: -3 }} className="card relative overflow-hidden !p-4 sm:!p-5">
      <div className={`absolute -top-10 -left-10 h-32 w-32 rounded-full bg-gradient-to-br ${tones[tone]} to-transparent blur-2xl`} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-2 font-display text-lg font-bold sm:text-2xl"><AnimatedNumber value={value} format={format} /></p>
          {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
        </div>
        {Icon && <div className={`hidden sm:grid h-11 w-11 place-items-center rounded-2xl bg-white/5 ${tones[tone].split(' ')[1]}`}><Icon size={20} /></div>}
      </div>
    </motion.div>
  );
}

export function Ring({ value = 0, size = 132, stroke = 12, label }) {
  const gid = 'rg' + useId().replace(/:/g, '');
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#34d3a6" /><stop offset="1" stopColor="#f5b81f" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.07)" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={`url(#${gid})`} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(value, 100) / 100) }} transition={{ duration: 1.6, ease }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div><div className="font-display text-3xl font-bold"><AnimatedNumber value={value} />%</div>{label && <div className="text-xs text-slate-400">{label}</div>}</div>
      </div>
    </div>
  );
}

// رسم أعمدة بسيط: محصّل مقابل المفوتر مع خط المصاريف
export function Bars({ data, height = 190 }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.billed, d.collected, d.expenses || 0]));
  return (
    <div className="flex items-end gap-3" style={{ height }}>
      {data.map((d, i) => (
        <div key={d.label} className="group relative flex flex-1 flex-col items-center gap-2">
          <div className="relative flex w-full items-end justify-center gap-1" style={{ height: height - 28 }}>
            <motion.div className="w-1/3 rounded-t-lg bg-white/10" initial={{ height: 0 }} animate={{ height: `${(d.billed / max) * 100}%` }} transition={{ delay: i * 0.08, duration: 0.9, ease }} />
            <motion.div className="w-1/3 rounded-t-lg bg-gradient-to-t from-mint-600 to-mint-300" initial={{ height: 0 }} animate={{ height: `${(d.collected / max) * 100}%` }} transition={{ delay: i * 0.08 + 0.1, duration: 0.9, ease }} />
            {d.expenses > 0 && (
              <motion.div className="absolute inset-x-1 h-0.5 rounded bg-volt-400 shadow-volt" initial={{ bottom: 0, opacity: 0 }} animate={{ bottom: `${(d.expenses / max) * 100}%`, opacity: 1 }} transition={{ delay: i * 0.08 + 0.3, duration: 0.9, ease }} />
            )}
            <div className="pointer-events-none absolute -top-14 z-10 hidden whitespace-nowrap rounded-xl bg-ink-700 px-3 py-1.5 text-xs shadow-lg group-hover:block">
              <div>محصّل: <b className="num">{Math.round(d.collected).toLocaleString('en')}</b></div>
              <div className="text-slate-400">مصاريف: <span className="num">{Math.round(d.expenses || 0).toLocaleString('en')}</span></div>
            </div>
          </div>
          <span className="text-[11px] text-slate-500">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Sheet({ open, onClose, title, children, wide }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ y: 60, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ duration: 0.4, ease }}
            className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-[2rem] border border-white/10 bg-ink-900 p-6 safe-b sm:rounded-[2rem] ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}>
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/15 sm:hidden" />
            <div className="mb-5 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">{title}</h3>
              <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/5 hover:bg-white/10" aria-label="إغلاق"><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, children, hint }) {
  return <label className="block"><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}</label>;
}

export function Spinner({ className = '' }) { return <Loader2 className={`animate-spin ${className}`} size={18} />; }

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="card flex flex-col items-center py-12 text-center">
      {Icon && <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-white/5 text-mint-300"><Icon size={28} /></motion.div>}
      <p className="font-display text-lg font-bold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-400">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-shimmer rounded-2xl bg-[linear-gradient(90deg,rgba(255,255,255,.03),rgba(255,255,255,.08),rgba(255,255,255,.03))] bg-[length:200%_100%] ${className}`} />;
}

// ───── Toasts ─────
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((text, type = 'ok') => {
    const id = Math.random();
    setItems((x) => [...x, { id, text, type }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} initial={{ y: -30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }}
              className={`pointer-events-auto flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-xl ${t.type === 'ok' ? 'border-mint-400/30 bg-ink-800/90' : 'border-rose-400/30 bg-ink-800/90'}`}>
              {t.type === 'ok' ? <CheckCircle2 size={18} className="text-mint-300" /> : <AlertCircle size={18} className="text-rose-300" />}
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

// خلفية متحركة (هالات ضوئية + شبكة)
export function Aurora() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 grid-bg" />
      <motion.div className="absolute -top-40 right-[-10%] h-[38rem] w-[38rem] rounded-full bg-mint-500/20 blur-[120px]" animate={{ x: [0, -60, 0], y: [0, 40, 0] }} transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div className="absolute bottom-[-20%] left-[-10%] h-[34rem] w-[34rem] rounded-full bg-volt-500/10 blur-[120px]" animate={{ x: [0, 60, 0], y: [0, -40, 0] }} transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }} />
    </div>
  );
}

export function useAsync(fn, deps = []) {
  const [state, set] = useState({ loading: true, data: null, error: null });
  const reload = useCallback(() => {
    set((s) => ({ ...s, loading: true }));
    return fn().then((data) => set({ loading: false, data, error: null })).catch((error) => set({ loading: false, data: null, error }));
  }, deps);
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload, setData: (d) => set((s) => ({ ...s, data: typeof d === 'function' ? d(s.data) : d })) };
}
