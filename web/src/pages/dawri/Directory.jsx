import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Stethoscope, Users, Clock } from 'lucide-react';
import { api } from '../../lib/api';
import { etaText } from '../../lib/useClinicStream';
import { Logo, Aurora, Skeleton, Empty, useAsync } from '../../ui';

// دليل العيادات مع حالة الانتظار المباشرة
export default function Directory() {
  const meta = useAsync(() => api('/q/meta'), []);
  const [f, setF] = useState({ gov: '', spec: '', q: '' });
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  const list = useAsync(() => api(`/q/directory?${qs}`), [qs]);
  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 pb-12">
      <Aurora />
      <header className="flex items-center justify-between py-4"><Link to="/dawri"><Logo /></Link><Link to="/dawri/register" className="btn-ghost !py-2 text-sm">انت طبيب؟</Link></header>
      <h1 className="mt-4 font-display text-3xl font-bold">لاگي طبيب <span className="text-grad">وشوف شكد الانتظار هسه</span></h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-1"><Search size={18} className="absolute right-4 top-3.5 text-slate-500" /><input className="input pr-11" placeholder="اسم الطبيب أو المنطقة" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        <select className="input" value={f.spec} onChange={(e) => setF({ ...f, spec: e.target.value })}><option value="" className="bg-ink-900">كل الاختصاصات</option>{meta.data?.specialties.map((s) => <option key={s} className="bg-ink-900">{s}</option>)}</select>
        <select className="input" value={f.gov} onChange={(e) => setF({ ...f, gov: e.target.value })}><option value="" className="bg-ink-900">كل المحافظات</option>{meta.data?.governorates.map((s) => <option key={s} className="bg-ink-900">{s}</option>)}</select>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {list.loading && !list.data && [...Array(4)].map((_, i) => <Skeleton key={i} className="h-40" />)}
        {list.data?.length === 0 && <div className="sm:col-span-2"><Empty icon={Stethoscope} title="ماكو نتائج" text="جرّب اختصاص أو محافظة ثانية." /></div>}
        {list.data?.map((c, i) => (
          <motion.div key={c.slug} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Link to={`/c/${c.slug}`} className="card block transition hover:bg-white/[0.07]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-400/15 text-sky-300"><Stethoscope size={22} /></div>
                  <div><p className="font-display font-bold">{c.doctor_name}</p><p className="text-xs text-slate-400">{c.specialty} · {c.governorate} — {c.area}</p></div>
                </div>
                <span className={`chip shrink-0 ${c.isOpen ? 'bg-mint-400/15 text-mint-300' : 'bg-white/5 text-slate-500'}`}>{c.isOpen ? 'مفتوحة' : 'مغلقة'}</span>
              </div>
              {c.isOpen && (
                <div className="mt-4 flex gap-4 text-sm">
                  <span className="flex items-center gap-1.5 text-slate-300"><Users size={15} className="text-slate-500" /> {c.waiting} ينتظرون</span>
                  <span className="flex items-center gap-1.5 text-slate-300"><Clock size={15} className="text-slate-500" /> {c.waiting ? etaText(c.waiting * c.avgMinutes) : 'بدون انتظار'}</span>
                  {c.onlineOpen && <span className="chip mr-auto bg-sky-400/15 text-sky-300">احجز أونلاين</span>}
                </div>
              )}
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
