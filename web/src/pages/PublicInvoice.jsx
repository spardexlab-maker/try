import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Zap } from 'lucide-react';
import { api } from '../lib/api';
import { iqd, monthName, STATUS } from '../lib/format';
import { Logo, Aurora, Skeleton, useAsync, ease } from '../ui';
import { PayFlow } from '../ui/PayFlow';

// صفحة الوصل العامة — يفتحها المشترك من رابط الواتساب أو QR بدون تسجيل
export default function PublicInvoice() {
  const { code } = useParams();
  const { data: i, error } = useAsync(() => api(`/public/invoice/${code}`), [code]);
  const due = i ? i.amount - i.paid : 0;
  return (
    <div className="mx-auto min-h-screen max-w-md px-4 py-8">
      <Aurora />
      <div className="mb-8 flex justify-center"><Logo /></div>
      {error ? <div className="card text-center text-slate-300">{error.message}</div>
        : !i ? <Skeleton className="h-96" />
        : (
          <motion.div initial={{ opacity: 0, y: 30, rotateX: 15 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ duration: 0.8, ease }} className="card !p-0 overflow-hidden">
            <div className="relative bg-gradient-to-br from-mint-500/25 to-volt-500/10 p-6">
              <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-volt-300"><Zap size={22} /></div>
                <div><p className="font-display text-lg font-bold">{i.provider_name}</p><p className="text-sm text-slate-300">وصل {monthName(i.period)}</p></div></div>
              <div className="mt-6 flex items-end justify-between">
                <div><p className="text-sm text-slate-400">{i.sub_name} · {i.units} {i.unit_label}</p><p className="font-display text-4xl font-bold num">{iqd(due || i.amount)}</p></div>
                <span className={`chip ${STATUS[i.status].c}`}>{STATUS[i.status].t}</span>
              </div>
            </div>
            <div className="relative h-6"><div className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-white/10" /><div className="absolute -right-3 top-0 h-6 w-6 rounded-full bg-ink-950" /><div className="absolute -left-3 top-0 h-6 w-6 rounded-full bg-ink-950" /></div>
            <div className="p-6 pt-2">
              {i.status === 'paid' ? (
                <div className="py-6 text-center"><motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}><CheckCircle2 size={56} className="mx-auto text-mint-300" /></motion.div><p className="mt-3 font-display text-xl font-bold">الوصل مدفوع</p><p className="text-sm text-slate-400">شكراً لك 🙏</p></div>
              ) : <PayFlow gateways={i.gateways} amount={due} start={(method) => api(`/public/invoice/${code}/pay`, { method: 'POST', body: { method } })} />}
              <p className="mt-6 text-center text-xs text-slate-500">رقم الوصل <span dir="ltr" className="font-mono">{i.code}</span> · <Link to="/login" className="text-mint-300">شوف كل اشتراكاتك</Link></p>
            </div>
          </motion.div>
        )}
    </div>
  );
}
