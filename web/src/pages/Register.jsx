import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Wifi, Bus, Droplet, Dumbbell, Box, ArrowLeft, ArrowRight } from 'lucide-react';
import AuthShell from './AuthShell';
import { api, session } from '../lib/api';
import { Field, Spinner, useToast } from '../ui';

const ICONS = { generator: Zap, internet: Wifi, school_line: Bus, water: Droplet, gym: Dumbbell, other: Box };
const PRICE_HINT = { generator: 'سعر الأمبير الشهري حسب تسعيرة المحافظة', internet: 'سعر الاشتراك الشهري', school_line: 'أجرة الطالب الشهرية', water: 'الاشتراك الشهري', gym: 'الاشتراك الشهري', other: 'السعر الشهري للوحدة' };

export default function Register() {
  const [meta, setMeta] = useState(null);
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ kind: 'generator', governorate: 'بغداد', unit_price: '' });
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const toast = useToast();
  useEffect(() => { api('/meta').then(setMeta).catch(() => {}); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (step < 2) return setStep(step + 1);
    setBusy(true);
    try {
      const r = await api('/auth/register-provider', { method: 'POST', body: f });
      session.set(r); toast('تم! عندك 30 يوم مجاناً 🎉'); nav('/app');
    } catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="سجّل خدمتك" sub="30 يوم مجاناً — بدون أي دفع">
      <div className="mb-6 flex gap-2">{[0, 1, 2].map((i) => <motion.div key={i} className="h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden"><motion.div className="h-full bg-mint-400" animate={{ width: step >= i ? '100%' : '0%' }} transition={{ duration: 0.5 }} /></motion.div>)}</div>
      <form onSubmit={submit}>
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.3 }} className="space-y-4">
            {step === 0 && (
              <>
                <p className="label">شنو نوع خدمتك؟</p>
                <div className="grid grid-cols-2 gap-3">
                  {meta && Object.entries(meta.kinds).map(([k, v]) => {
                    const I = ICONS[k];
                    return (
                      <motion.button type="button" whileTap={{ scale: 0.95 }} key={k} onClick={() => setF({ ...f, kind: k, unit_label: v.unit })}
                        className={`rounded-2xl border p-4 text-right transition ${f.kind === k ? 'border-mint-400 bg-mint-400/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'}`}>
                        <I size={22} className={f.kind === k ? 'text-mint-300' : 'text-slate-400'} />
                        <p className="mt-2 text-sm font-semibold">{v.name}</p>
                      </motion.button>
                    );
                  })}
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <Field label="اسم الخدمة"><input className="input" required placeholder="مثلاً: مولدة الزهراء" value={f.providerName || ''} onChange={set('providerName')} /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="المحافظة"><select className="input" value={f.governorate} onChange={set('governorate')}>{meta?.governorates.map((g) => <option key={g} className="bg-ink-900">{g}</option>)}</select></Field>
                  <Field label="المنطقة"><input className="input" placeholder="الحي / المحلة" value={f.area || ''} onChange={set('area')} /></Field>
                </div>
                <Field label={PRICE_HINT[f.kind]} hint="تگدر تغيّره كل شهر"><input className="input num" inputMode="numeric" placeholder="12000" value={f.unit_price} onChange={set('unit_price')} /></Field>
              </>
            )}
            {step === 2 && (
              <>
                <Field label="اسمك"><input className="input" required value={f.name || ''} onChange={set('name')} /></Field>
                <Field label="رقم الهاتف"><input className="input num" dir="ltr" required inputMode="tel" placeholder="07XX XXX XXXX" value={f.phone || ''} onChange={set('phone')} /></Field>
                <Field label="كلمة المرور"><input className="input" type="password" required minLength={6} value={f.password || ''} onChange={set('password')} /></Field>
              </>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex gap-3">
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="btn-ghost"><ArrowRight size={18} /></button>}
          <button className="btn-primary flex-1" disabled={busy}>{busy ? <Spinner /> : step < 2 ? <>التالي <ArrowLeft size={18} /></> : 'إنشاء الحساب'}</button>
        </div>
      </form>
    </AuthShell>
  );
}
