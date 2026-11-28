import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';
import { api, session, homeFor } from '../lib/api';
import { iqd, METHOD } from '../lib/format';
import { Aurora, Spinner, useAsync } from '../ui';

function Confetti() {
  const colors = ['#34d3a6', '#f5b81f', '#6ee7c8', '#fde68a', '#38bdf8'];
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      {[...Array(40)].map((_, i) => (
        <motion.span key={i} className="absolute top-0 h-3 w-2 rounded-sm" style={{ left: `${(i * 37) % 100}%`, background: colors[i % 5] }}
          initial={{ y: -20, rotate: 0, opacity: 1 }} animate={{ y: '105vh', rotate: 360 * (i % 2 ? 1 : -1), opacity: [1, 1, 0] }}
          transition={{ duration: 2.5 + (i % 5) * 0.4, delay: (i % 10) * 0.08, ease: 'easeIn' }} />
      ))}
    </div>
  );
}

export default function Paid() {
  const { id } = useParams();
  const { data } = useAsync(() => api(`/pay/${id}/status`), [id]);
  const s = session.get();
  const back = s ? homeFor(s.user.role) : '/';
  const ok = data?.status === 'success';
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <Aurora />
      {ok && <Confetti />}
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-sm text-center">
        {!data ? <Spinner className="mx-auto" /> : (<>
          <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}>
            {ok ? <CheckCircle2 size={72} className="mx-auto text-mint-300" /> : data.status === 'pending' ? <Clock size={72} className="mx-auto text-volt-300" /> : <XCircle size={72} className="mx-auto text-rose-300" />}
          </motion.div>
          <p className="mt-4 font-display text-2xl font-bold">{ok ? 'تم الدفع بنجاح' : data.status === 'pending' ? 'بانتظار التأكيد' : 'لم يكتمل الدفع'}</p>
          <p className="mt-2 text-slate-400"><span className="num">{iqd(data.amount)}</span> · {METHOD[data.method]}</p>
          <Link to={back} className="btn-primary mt-6 w-full">رجوع</Link>
        </>)}
      </motion.div>
    </div>
  );
}
