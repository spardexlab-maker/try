import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, FlaskConical } from 'lucide-react';
import { api } from '../../lib/api';
import { iqd } from '../../lib/format';
import { Aurora, Spinner } from '../../ui';

// صفحة الدفع: محاكي الدفع التجريبي + نتيجة الدفع (ترجع لها زين كاش أيضاً)
export default function AzimaPay() {
  const { id } = useParams();
  const [pay, setPay] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => api(`/az/pay/${id}`).then(setPay).catch(() => setPay({ status: 'missing' }));
  useEffect(() => { load(); }, [id]);
  const confirm = async (ok) => { setBusy(true); await api(`/az/pay/${id}/mock`, { method: 'POST', body: { ok } }); await load(); setBusy(false); };
  return (
    <div className="grid min-h-screen place-items-center px-4" style={{ background: 'radial-gradient(ellipse at top,#1d160a,#060b14 60%)' }}>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-sm text-center">
        {!pay ? <Spinner className="mx-auto" /> : pay.status === 'pending' && pay.method === 'mock' ? (
          <>
            <FlaskConical className="mx-auto text-volt-300" size={40} />
            <p className="mt-3 font-display text-xl font-bold">دفع تجريبي</p>
            <p className="text-sm text-slate-400">بدون فلوس حقيقية</p>
            <p className="my-5 font-display text-4xl font-bold num">{iqd(pay.amount)}</p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => confirm(false)} disabled={busy} className="btn-ghost">رفض</button>
              <button onClick={() => confirm(true)} disabled={busy} className="btn-volt">{busy ? <Spinner /> : 'تأكيد'}</button>
            </div>
          </>
        ) : pay.status === 'success' ? (
          <>
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}><CheckCircle2 className="mx-auto text-mint-300" size={64} /></motion.div>
            <p className="mt-3 font-display text-2xl font-bold">تفعّلت دعوتك 🎉</p>
            <p className="text-sm text-slate-400">ارجع للتطبيق ودز الرابط للضيوف</p>
            <Link to="/azima/app" className="btn-volt mt-6 w-full">حسابي</Link>
          </>
        ) : (
          <>
            {pay.status === 'pending' ? <Spinner className="mx-auto" /> : <XCircle className="mx-auto text-rose-300" size={64} />}
            <p className="mt-3 font-display text-xl font-bold">{pay.status === 'pending' ? 'بانتظار التأكيد…' : 'ما اكتمل الدفع'}</p>
            <Link to="/azima/app" className="btn-ghost mt-6 w-full">رجوع</Link>
          </>
        )}
      </motion.div>
    </div>
  );
}
