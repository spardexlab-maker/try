import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Banknote, TrendingUp, AlertCircle, Users, Fuel, Receipt, MessageCircle, Plus, ArrowLeft } from 'lucide-react';
import { api } from '../../lib/api';
import { iqd, num, monthName, shortMonth, METHOD } from '../../lib/format';
import { Stat, Ring, Bars, Skeleton, useAsync, ease } from '../../ui';
import { useProvider, PageHead } from './ProviderApp';

export default function Dashboard() {
  const { provider } = useProvider();
  const { data: d, loading } = useAsync(() => api('/p/summary'), []);
  if (loading || !d) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-32" />)}</div>;
  const methodTotal = d.methods.reduce((s, m) => s + m.s, 0) || 1;
  const greeting = new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير';

  return (
    <div>
      <PageHead title={`${greeting} ☀️`} sub={`${provider.name} · ${monthName(d.period)}`}
        action={<div className="flex gap-2">
          <Link to="invoices" className="btn-primary !py-2.5 text-sm"><Receipt size={16} /> فواتير الشهر</Link>
          <Link to="subscribers" className="btn-ghost !py-2.5 text-sm"><Plus size={16} /> مشترك</Link>
        </div>} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={Banknote} label="المحصّل هذا الشهر" value={d.collected} format={iqd} sub={`من ${iqd(d.billed)}`} />
        <Stat icon={TrendingUp} label="الربح الصافي" value={d.profit} format={iqd} tone={d.profit >= 0 ? 'volt' : 'rose'} sub="المحصّل − المصاريف" delay={0.05} />
        <Stat icon={AlertCircle} label="ديون متراكمة" value={d.totalDebt} format={iqd} tone="rose" sub="كل الأشهر" delay={0.1} />
        <Stat icon={Users} label="المشتركين الفعّالين" value={d.subscribers} sub={`${num(d.units)} ${provider.unit_label}`} tone="sky" delay={0.15} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, ease }} className="card lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div><p className="font-display text-lg font-bold">آخر 6 أشهر</p><p className="text-xs text-slate-400">المفوتر · المحصّل · <span className="text-volt-300">خط المصاريف</span></p></div>
          </div>
          <Bars data={d.history.map((h) => ({ label: shortMonth(h.period), billed: h.billed, collected: h.collected, expenses: h.expenses }))} />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, ease }} className="card flex flex-col items-center justify-center text-center">
          <p className="mb-4 font-display text-lg font-bold">نسبة التحصيل</p>
          <Ring value={d.rate} label="من فواتير الشهر" />
          <div className="mt-6 w-full space-y-2">
            {d.methods.map((m) => (
              <div key={m.method}>
                <div className="flex justify-between text-xs"><span className="text-slate-400">{METHOD[m.method]}</span><span className="num">{iqd(m.s)}</span></div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/5"><motion.div className="h-full rounded-full bg-mint-400" initial={{ width: 0 }} animate={{ width: `${(m.s / methodTotal) * 100}%` }} transition={{ duration: 1, ease }} /></div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          { to: 'collect', i: MessageCircle, t: 'ذكّر المتأخرين', d: 'رسائل واتساب فيها رابط الدفع', c: 'text-[#25D366]' },
          { to: 'expenses', i: Fuel, t: 'سجّل مصروف', d: `مصاريف الشهر: ${iqd(d.expenses)}`, c: 'text-volt-300' },
          { to: 'inbox', i: AlertCircle, t: 'البلاغات', d: d.openReports ? `${d.openReports} بلاغ مفتوح` : 'ماكو بلاغات', c: d.openReports ? 'text-rose-300' : 'text-slate-400' },
        ].map((x, i) => (
          <motion.div key={x.to} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.05, ease }}>
            <Link to={x.to} className="card group flex items-center gap-4 hover:bg-white/[0.07]">
              <div className={`grid h-12 w-12 place-items-center rounded-2xl bg-white/5 ${x.c}`}><x.i size={22} /></div>
              <div className="flex-1"><p className="font-semibold">{x.t}</p><p className="text-xs text-slate-400">{x.d}</p></div>
              <ArrowLeft size={18} className="text-slate-500 transition group-hover:-translate-x-1" />
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
