import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, Lock, KeyRound, Store, User, Sparkles } from 'lucide-react';
import AuthShell from './AuthShell';
import { api, session, homeFor } from '../lib/api';
import { Field, Spinner, useToast } from '../ui';

export default function Login() {
  const [tab, setTab] = useState('provider');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [devCode, setDevCode] = useState('');
  const nav = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();

  const done = (r) => { session.set(r); toast(`أهلاً ${r.user.name} 👋`); nav(homeFor(r.user.role)); };
  const run = async (fn) => { setBusy(true); try { await fn(); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); } };

  const loginPw = (e) => { e?.preventDefault(); run(async () => done(await api('/auth/login', { method: 'POST', body: { phone, password } }))); };
  const requestOtp = (e) => { e.preventDefault(); run(async () => { const r = await api('/auth/otp/request', { method: 'POST', body: { phone } }); setOtpSent(true); setDevCode(r.devCode || ''); toast('أرسلنا رمز التحقق على الواتساب'); }); };
  const verifyOtp = (e) => { e.preventDefault(); run(async () => done(await api('/auth/otp/verify', { method: 'POST', body: { phone, code } }))); };

  const demo = (p, pw) => run(async () => done(await api('/auth/login', { method: 'POST', body: { phone: p, password: pw } })));
  const demoSub = () => run(async () => { const r = await api('/auth/otp/request', { method: 'POST', body: { phone: '07833333333' } }); if (!r.devCode) throw new Error('الرمز أُرسل للهاتف'); done(await api('/auth/otp/verify', { method: 'POST', body: { phone: '07833333333', code: r.devCode } })); });

  return (
    <AuthShell title="تسجيل الدخول" sub="هلا بيك من جديد">
      <div className="relative mb-6 grid grid-cols-2 rounded-2xl bg-white/5 p-1">
        {[['provider', 'صاحب خدمة / جابي', Store], ['subscriber', 'مشترك', User]].map(([k, t, I]) => (
          <button key={k} onClick={() => setTab(k)} className={`relative z-10 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${tab === k ? 'text-ink-950' : 'text-slate-300'}`}>
            {tab === k && <motion.span layoutId="tab" className="absolute inset-0 -z-10 rounded-xl bg-mint-400" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />}
            <I size={16} /> {t}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        {tab === 'provider' ? (
          <motion.form key="p" onSubmit={loginPw} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-4">
            <Field label="رقم الهاتف"><div className="relative"><Phone size={18} className="absolute right-4 top-3.5 text-slate-500" /><input className="input pr-11 num" dir="ltr" inputMode="tel" placeholder="07XX XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} /></div></Field>
            <Field label="كلمة المرور"><div className="relative"><Lock size={18} className="absolute right-4 top-3.5 text-slate-500" /><input className="input pr-11" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div></Field>
            <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'دخول'}</button>
            <p className="text-center text-sm text-slate-400">ما عندك حساب؟ <Link to="/register" className="text-mint-300 hover:underline">سجّل خدمتك مجاناً</Link></p>
          </motion.form>
        ) : (
          <motion.form key="s" onSubmit={otpSent ? verifyOtp : requestOtp} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-4">
            <Field label="رقم هاتفك المسجّل عند المولدة / الخدمة"><div className="relative"><Phone size={18} className="absolute right-4 top-3.5 text-slate-500" /><input className="input pr-11 num" dir="ltr" inputMode="tel" placeholder="07XX XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={otpSent} /></div></Field>
            {otpSent && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                <Field label="رمز التحقق" hint={devCode ? `وضع التطوير — الرمز: ${devCode}` : 'وصلك على الواتساب'}>
                  <div className="relative"><KeyRound size={18} className="absolute right-4 top-3.5 text-slate-500" /><input className="input pr-11 text-center text-xl tracking-[.5em] num" dir="ltr" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} autoFocus /></div>
                </Field>
              </motion.div>
            )}
            <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : otpSent ? 'تأكيد' : 'أرسل الرمز'}</button>
          </motion.form>
        )}
      </AnimatePresence>

      {(params.get('demo') || import.meta.env.DEV) && (
        <div className="mt-6 rounded-2xl border border-volt-400/20 bg-volt-400/5 p-4">
          <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-volt-300"><Sparkles size={16} /> جرّب الحسابات التجريبية</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button onClick={() => demo('07811111111', '123456')} className="btn-ghost !py-2 !text-xs">صاحب مولدة</button>
            <button onClick={() => demo('07822222222', '123456')} className="btn-ghost !py-2 !text-xs">جابي</button>
            <button onClick={demoSub} className="btn-ghost !py-2 !text-xs">مشترك</button>
            <button onClick={() => demo('07844444444', '123456')} className="btn-ghost !py-2 !text-xs">طبيب (دوري)</button>
            <button onClick={() => demo('07855555555', '123456')} className="btn-ghost !py-2 !text-xs">سكرتيرة (دوري)</button>
            <button onClick={() => run(async () => done(await api('/az/auth/login', { method: 'POST', body: { phone: '07877777777', password: '123456' } })))} className="btn-ghost !py-2 !text-xs">صاحب دعوة (عزيمة)</button>
            <button onClick={() => demo('07700000000', 'admin123')} className="btn-ghost !py-2 !text-xs">مدير المنصة</button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
