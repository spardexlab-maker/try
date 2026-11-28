import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Target, Store, Users, Coins, Banknote, LogOut, CheckCircle2, Circle } from 'lucide-react';
import { api, session } from '../lib/api';
import { iqd, localPhone } from '../lib/format';
import { Logo, Aurora, Stat, Ring, Skeleton, useAsync, useToast, ease } from '../ui';

const KIND = { generator: 'مولدة', internet: 'إنترنت', school_line: 'خط طلاب', water: 'ماء RO', gym: 'نادي', other: 'أخرى' };
const CPLAN = { trial: 'تجربة', basic: 'عيادة', pro: 'عيادة برو', center: 'مجمّع طبي' };
const PLAN = { trial: 'تجربة', basic: 'أساسي', pro: 'احترافي', business: 'مؤسسات', expired: 'منتهي' };

export default function Admin() {
  const { data: d, reload } = useAsync(() => api('/admin/overview'), []);
  const nav = useNavigate();
  const toast = useToast();
  const setPlan = async (p, plan) => {
    const days = plan === 'trial' ? 30 : Number(prompt('عدد الأيام', '30')) || 30;
    await api(`/admin/providers/${p.id}`, { method: 'PUT', body: { plan, days } }); toast('تم التحديث'); reload();
  };
  const income = d ? d.mrr + d.clinicMrr + d.feeRev : 0;
  const pct = d ? Math.round((income / d.goal) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Aurora />
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3"><Logo /><span className="chip bg-volt-400/15 text-volt-300">لوحة المدير</span></div>
        <button onClick={() => { session.clear(); nav('/'); }} className="btn-ghost !px-3 !py-2 text-sm"><LogOut size={16} /> خروج</button>
      </header>
      {!d ? <div className="grid gap-4 md:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}</div> : (<>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ease }} className="card mb-4 flex flex-col items-center gap-6 sm:flex-row">
          <Ring value={pct} size={150} label="من الهدف" />
          <div className="flex-1">
            <p className="flex items-center gap-2 font-display text-xl font-bold"><Target className="text-volt-300" size={20} /> الهدف الشهري: {iqd(d.goal)}</p>
            <p className="mt-2 text-slate-400">الدخل الشهري المتكرر الحالي <b className="text-white num">{iqd(income)}</b> — تحتاج تقريباً <b className="text-mint-300 num">{Math.max(0, Math.ceil((d.goal - income) / 50000))}</b> مزوّد إضافي بخطة «احترافي».</p>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/5"><motion.div className="h-full rounded-full bg-gradient-to-l from-mint-300 to-volt-400" initial={{ width: 0 }} animate={{ width: `${Math.min(pct, 100)}%` }} transition={{ duration: 1.5, ease }} /></div>
          </div>
        </motion.div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat icon={Coins} label="MRR وصل + دوري" value={d.mrr + d.clinicMrr} format={iqd} sub={`وصل ${iqd(d.mrr)} · دوري ${iqd(d.clinicMrr)}`} />
          <Stat icon={Banknote} label="عمولات الدفع هذا الشهر" value={d.feeRev} format={iqd} tone="volt" delay={0.05} />
          <Stat icon={Store} label="المزوّدين + العيادات" value={d.providers.length + d.clinics.length} sub={`${d.providers.length} مزود · ${d.clinics.length} عيادة`} tone="sky" delay={0.1} />
          <Stat icon={Users} label="المشتركين على المنصة" value={d.totalSubs} tone="mint" sub={`حجم المدفوعات: ${iqd(d.volume)}`} delay={0.15} />
        </div>

        <div className="card mt-4 overflow-x-auto !p-3">
          <p className="p-3 font-display font-bold">عيادات «دوري»</p>
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="text-right text-xs text-slate-500"><th className="p-3">العيادة</th><th>الاختصاص</th><th>المحافظة</th><th>مراجعين</th><th>الخطة</th><th></th></tr></thead>
            <tbody>
              {d.clinics.map((c) => (
                <tr key={c.id} className="border-t border-white/5">
                  <td className="p-3"><a href={`/c/${c.slug}`} target="_blank" rel="noreferrer" className="font-semibold hover:text-sky-300">{c.name}</a><p className="text-xs text-slate-500">{c.doctor_name}</p></td>
                  <td>{c.specialty}</td><td>{c.governorate}</td><td className="num">{c.patients}</td>
                  <td><span className="chip bg-white/5">{CPLAN[c.plan]}</span></td>
                  <td><select className="rounded-xl bg-white/5 px-2 py-1 text-xs" value="" onChange={async (e) => { if (!e.target.value) return; await api(`/admin/clinics/${c.id}`, { method: 'PUT', body: { plan: e.target.value, days: Number(prompt('عدد الأيام', '30')) || 30 } }); reload(); }}>
                    <option value="" className="bg-ink-900">تغيير…</option>{Object.entries(CPLAN).map(([k, v]) => <option key={k} value={k} className="bg-ink-900">{v}</option>)}
                  </select></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="card overflow-x-auto lg:col-span-2 !p-3">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="text-right text-xs text-slate-500"><th className="p-3">المزوّد</th><th>النوع</th><th>المحافظة</th><th>مشتركين</th><th>الخطة</th><th></th></tr></thead>
              <tbody>
                {d.providers.map((p) => (
                  <tr key={p.id} className="border-t border-white/5">
                    <td className="p-3"><p className="font-semibold">{p.name}</p><p className="text-xs text-slate-500 num" dir="ltr">{p.owner_name} · {localPhone(p.owner_phone)}</p></td>
                    <td>{KIND[p.kind]}</td><td>{p.governorate}</td><td className="num">{p.subs}</td>
                    <td><span className="chip bg-white/5">{PLAN[p.plan]}</span><p className="text-[10px] text-slate-500">{p.plan_until?.slice(0, 10)}</p></td>
                    <td><select className="rounded-xl bg-white/5 px-2 py-1 text-xs" value="" onChange={(e) => e.target.value && setPlan(p, e.target.value)}>
                      <option value="" className="bg-ink-900">تغيير…</option>{Object.entries(PLAN).filter(([k]) => k !== 'expired').map(([k, v]) => <option key={k} value={k} className="bg-ink-900">{v}</option>)}
                    </select></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-4">
            <div className="card">
              <p className="mb-3 font-display font-bold">بوابات الدفع</p>
              {[['zaincash', 'زين كاش (تاجر)'], ['fib', 'FIB Online Payments'], ['mock', 'وضع تجريبي']].map(([k, t]) => (
                <p key={k} className="flex items-center gap-2 py-1 text-sm">{d.gateways.includes(k) ? <CheckCircle2 size={16} className="text-mint-300" /> : <Circle size={16} className="text-slate-600" />} {t}</p>
              ))}
              <p className="mt-2 text-xs text-slate-500">فعّلها من ملف ‎.env — راجع docs/PAYMENTS.md</p>
            </div>
            <div className="card">
              <p className="mb-3 font-display font-bold">حسب المحافظة</p>
              {d.byGov.map((g) => <div key={g.governorate} className="flex justify-between py-1 text-sm"><span>{g.governorate}</span><span className="num text-slate-400">{g.c}</span></div>)}
            </div>
          </div>
        </div>
      </>)}
    </div>
  );
}
