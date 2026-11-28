import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FlaskConical } from 'lucide-react';
import { api } from '../lib/api';
import { iqd } from '../lib/format';
import { Aurora, Spinner, useAsync, useToast } from '../ui';

// محاكي بوابة الدفع — للعرض والتجربة فقط
export default function MockPay() {
  const { id } = useParams();
  const { data } = useAsync(() => api(`/pay/${id}/status`), [id]);
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const toast = useToast();
  const confirm = async (ok) => {
    setBusy(true);
    try { await api(`/pay/mock/${id}/confirm`, { method: 'POST', body: { ok } }); nav(`/paid/${id}`); } catch (e) { toast(e.message, 'err'); setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <Aurora />
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="card w-full max-w-sm text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-volt-400/15 text-volt-300"><FlaskConical /></div>
        <p className="mt-4 font-display text-xl font-bold">بوابة دفع تجريبية</p>
        <p className="mt-1 text-sm text-slate-400">تحاكي زين كاش / FIB — بدون فلوس حقيقية</p>
        {data && <p className="mt-6 font-display text-4xl font-bold num">{iqd(data.amount + data.fee)}</p>}
        {data?.fee > 0 && <p className="text-xs text-slate-500">يتضمن رسوم خدمة {iqd(data.fee)}</p>}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={() => confirm(false)} disabled={busy} className="btn-ghost">رفض</button>
          <button onClick={() => confirm(true)} disabled={busy} className="btn-primary">{busy ? <Spinner /> : 'تأكيد الدفع'}</button>
        </div>
      </motion.div>
    </div>
  );
}
