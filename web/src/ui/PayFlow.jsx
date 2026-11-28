import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Smartphone, Building2, FlaskConical, ArrowLeft } from 'lucide-react';
import { api } from '../lib/api';
import { iqd } from '../lib/format';
import { Spinner, useToast } from './index';

export const GATEWAYS = {
  zaincash: { name: 'زين كاش', sub: 'من محفظة زين كاش', icon: Smartphone, c: 'from-fuchsia-500/25 to-fuchsia-500/5 text-fuchsia-200 border-fuchsia-400/30' },
  fib: { name: 'المصرف العراقي الأول FIB', sub: 'من تطبيق FIB أو امسح QR', icon: Building2, c: 'from-sky-500/25 to-sky-500/5 text-sky-200 border-sky-400/30' },
  mock: { name: 'دفع تجريبي', sub: 'للعرض فقط — بدون فلوس حقيقية', icon: FlaskConical, c: 'from-volt-500/20 to-volt-500/5 text-volt-200 border-volt-400/30' },
};

// اختيار البوابة ثم التوجيه أو عرض QR الخاص بـ FIB مع متابعة الحالة
export function PayFlow({ gateways = [], start, amount, feeNote = true }) {
  const [busy, setBusy] = useState(null);
  const [fib, setFib] = useState(null);
  const nav = useNavigate();
  const toast = useToast();

  useEffect(() => {
    if (!fib) return;
    const t = setInterval(async () => {
      const s = await api(`/pay/${fib.paymentId}/status`).catch(() => null);
      if (s && s.status !== 'pending') { clearInterval(t); nav(`/paid/${fib.paymentId}`); }
    }, 3000);
    return () => clearInterval(t);
  }, [fib]);

  const go = async (method) => {
    setBusy(method);
    try {
      const r = await start(method);
      if (method === 'fib' && r.qrCode) return setFib(r);
      if (r.redirectUrl.startsWith('/')) nav(r.redirectUrl); else window.location.href = r.redirectUrl;
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(null); }
  };

  if (fib) return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
      <p className="text-sm text-slate-400">امسح الرمز من تطبيق FIB</p>
      <img src={fib.qrCode} alt="FIB QR" className="mx-auto mt-3 h-52 w-52 rounded-2xl bg-white p-2" />
      <p className="mt-3 text-sm">أو أدخل الرمز: <b className="font-mono text-lg tracking-widest" dir="ltr">{fib.readableCode}</b></p>
      <a href={fib.redirectUrl} className="btn-primary mt-4 w-full">فتح تطبيق FIB <ArrowLeft size={16} /></a>
      <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400"><Spinner /> بانتظار تأكيد الدفع…</p>
    </motion.div>
  );

  return (
    <div className="space-y-3">
      {gateways.length === 0 && <p className="rounded-2xl bg-white/5 p-4 text-sm text-slate-400">الدفع الإلكتروني غير مفعّل حالياً — ادفع نقداً للجابي.</p>}
      {gateways.map((g, i) => { const G = GATEWAYS[g]; if (!G) return null; return (
        <motion.button key={g} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} whileTap={{ scale: 0.98 }}
          onClick={() => go(g)} disabled={!!busy}
          className={`flex w-full items-center gap-4 rounded-2xl border bg-gradient-to-l p-4 text-right transition hover:brightness-125 ${G.c}`}>
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><G.icon size={22} /></div>
          <div className="flex-1"><p className="font-semibold text-white">{G.name}</p><p className="text-xs opacity-80">{G.sub}</p></div>
          {busy === g ? <Spinner /> : <ArrowLeft size={18} />}
        </motion.button>
      ); })}
      {feeNote && amount > 0 && <p className="pt-1 text-center text-xs text-slate-500">رسوم خدمة الدفع الإلكتروني 1% (بحد أقصى {iqd(1000)})</p>}
    </div>
  );
}
