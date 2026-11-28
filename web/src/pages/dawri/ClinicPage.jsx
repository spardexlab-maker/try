import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Stethoscope, MapPin, Clock, Banknote, Phone, Users, Ticket, Radio } from 'lucide-react';
import { api } from '../../lib/api';
import { iqd, localPhone } from '../../lib/format';
import { useClinicStream, etaText } from '../../lib/useClinicStream';
import { Aurora, Field, Spinner, Skeleton, useToast, ease } from '../../ui';

// صفحة العيادة العامة: الحالة المباشرة + حجز دور
export default function ClinicPage() {
  const { slug } = useParams();
  const { state, error, live } = useClinicStream(slug);
  const [f, setF] = useState({ name: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const toast = useToast();
  const book = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const r = await api(`/q/c/${slug}/book`, { method: 'POST', body: f }); if (r.existing) toast('عندك دور محجوز اليوم'); nav(`/t/${r.token}`); }
    catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };
  if (error) return <div className="grid min-h-screen place-items-center"><Aurora /><p className="card">{error}</p></div>;
  if (!state) return <div className="mx-auto max-w-md p-6"><Skeleton className="h-96" /></div>;
  const c = state.clinic;
  const eta = state.waiting.length * state.avgMinutes;

  return (
    <div className="mx-auto min-h-screen max-w-md px-4 pb-12 pt-6">
      <Aurora />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ease }} className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-sky-500/25 via-ink-800 to-mint-500/15 p-6">
        <div className="flex items-center gap-3">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-sky-200"><Stethoscope size={26} /></div>
          <div><p className="font-display text-xl font-bold">{c.doctor_name}</p><p className="text-sm text-slate-300">{c.specialty} · {c.name}</p></div>
        </div>
        <div className="mt-5 flex items-center justify-between">
          <span className={`chip ${state.isOpen ? 'bg-mint-400/20 text-mint-200' : 'bg-rose-400/15 text-rose-200'}`}>
            <span className={`h-2 w-2 rounded-full ${state.isOpen ? 'bg-mint-300 animate-pulse' : 'bg-rose-300'}`} /> {state.isOpen ? 'العيادة مفتوحة' : 'العيادة مغلقة'}
          </span>
          {live && <span className="chip bg-white/10 text-slate-300"><Radio size={12} className="animate-pulse" /> مباشر</span>}
        </div>
      </motion.div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="card !p-3"><p className="text-xs text-slate-400">الدور الحالي</p><p className="font-display text-3xl font-bold num">{state.current ?? '—'}</p></div>
        <div className="card !p-3"><p className="text-xs text-slate-400">ينتظرون</p><p className="font-display text-3xl font-bold num">{state.waiting.length}</p></div>
        <div className="card !p-3"><p className="text-xs text-slate-400">الانتظار</p><p className="mt-1.5 font-display text-sm font-bold">{state.waiting.length ? etaText(eta) : 'ماكو'}</p></div>
      </div>

      {state.onlineOpen ? (
        <motion.form onSubmit={book} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card mt-4 space-y-3">
          <p className="flex items-center gap-2 font-display text-lg font-bold"><Ticket size={20} className="text-mint-300" /> احجز دورك من البيت</p>
          <Field label="الاسم"><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="رقم الهاتف"><input className="input num" dir="ltr" required inputMode="tel" placeholder="07XX XXX XXXX" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <button className="btn-primary w-full text-lg" disabled={busy}>{busy ? <Spinner /> : `احجز — رقمك راح يكون ${(Math.max(state.current || 0, ...state.waiting, 0) || 0) + 1}`}</button>
          <p className="text-center text-xs text-slate-500">تتابع دورك مباشرة وتجي قبل دورك بشوية</p>
        </motion.form>
      ) : (
        <div className="card mt-4 text-center text-sm text-slate-400">{state.isOpen ? 'الحجز الإلكتروني متوقف حالياً — راجع السكرتير' : 'الحجز يفتح لما تفتح العيادة'}</div>
      )}

      <div className="card mt-4 space-y-3 text-sm">
        {c.hours && <p className="flex items-center gap-2"><Clock size={16} className="text-slate-500" /> {c.hours}</p>}
        {(c.area || c.address) && <p className="flex items-center gap-2"><MapPin size={16} className="text-slate-500" /> {c.governorate} — {c.area} {c.address && `· ${c.address}`}</p>}
        {c.fee > 0 && <p className="flex items-center gap-2"><Banknote size={16} className="text-slate-500" /> الكشفية {iqd(c.fee)}</p>}
        {c.phone && <a href={`tel:${localPhone(c.phone)}`} className="flex items-center gap-2 text-sky-300"><Phone size={16} /> <span dir="ltr" className="num">{localPhone(c.phone)}</span></a>}
        <p className="flex items-center gap-2 text-slate-400"><Users size={16} className="text-slate-500" /> شاف اليوم {state.done} مراجع</p>
      </div>
      <p className="mt-6 text-center text-xs text-slate-600"><Link to="/doctors" className="text-slate-400">دليل العيادات</Link> · بواسطة <Link to="/dawri" className="text-slate-400">دوري</Link></p>
    </div>
  );
}
