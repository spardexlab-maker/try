import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Fuel, Wrench, Users, Receipt, Trash2, Wallet } from 'lucide-react';
import { api } from '../../lib/api';
import { iqd } from '../../lib/format';
import { Sheet, Field, Spinner, Empty, useAsync, useToast } from '../../ui';
import { PageHead } from './ProviderApp';

const CATS = [['كاز (ديزل)', Fuel], ['صيانة وزيوت', Wrench], ['رواتب', Users], ['إيجار', Receipt], ['أخرى', Wallet]];
const icon = (c) => (CATS.find(([k]) => k === c) || CATS[4])[1];

export default function Expenses() {
  const list = useAsync(() => api('/p/expenses'), []);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ category: CATS[0][0] });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const items = list.data || [];
  const month = new Date().toISOString().slice(0, 7);
  const monthTotal = items.filter((e) => e.date.startsWith(month)).reduce((s, e) => s + e.amount, 0);

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api('/p/expenses', { method: 'POST', body: f }); toast('تم التسجيل'); setOpen(false); setF({ category: CATS[0][0] }); list.reload(); }
    catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };
  const del = async (id) => { await api(`/p/expenses/${id}`, { method: 'DELETE' }); list.reload(); };

  return (
    <div>
      <PageHead title="المصاريف" sub={`هذا الشهر: ${iqd(monthTotal)}`} action={<button onClick={() => setOpen(true)} className="btn-primary !py-2.5 text-sm"><Plus size={16} /> مصروف</button>} />
      {items.length === 0 && !list.loading ? <Empty icon={Fuel} title="سجّل مصاريفك" text="الكاز، الزيوت، الرواتب… حتى تعرف ربحك الصافي الحقيقي." />
        : <div className="card !p-2">
          <AnimatePresence>
            {items.map((e) => { const I = icon(e.category); return (
              <motion.div layout key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-white/[0.04]">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-volt-400/10 text-volt-300"><I size={18} /></div>
                <div className="flex-1"><p className="font-semibold">{e.category}</p><p className="text-xs text-slate-500">{e.date}{e.note && ` · ${e.note}`}</p></div>
                <p className="font-bold num">{iqd(e.amount)}</p>
                <button onClick={() => del(e.id)} className="grid h-8 w-8 place-items-center rounded-xl text-slate-500 hover:bg-rose-400/10 hover:text-rose-300" aria-label="حذف"><Trash2 size={14} /></button>
              </motion.div>
            ); })}
          </AnimatePresence>
        </div>}
      <Sheet open={open} onClose={() => setOpen(false)} title="مصروف جديد">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {CATS.map(([c, I]) => (
              <button type="button" key={c} onClick={() => setF({ ...f, category: c })} className={`rounded-2xl border p-3 text-xs transition ${f.category === c ? 'border-volt-400 bg-volt-400/10 text-volt-200' : 'border-white/10 bg-white/[0.03]'}`}>
                <I size={18} className="mx-auto mb-1" />{c}
              </button>
            ))}
          </div>
          <Field label="المبلغ (د.ع)"><input className="input num text-lg" inputMode="numeric" required value={f.amount || ''} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
          <Field label="ملاحظة"><input className="input" placeholder="مثلاً: 4 براميل" value={f.note || ''} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
          <Field label="التاريخ"><input type="date" className="input [color-scheme:dark]" value={f.date || new Date().toISOString().slice(0, 10)} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <button className="btn-volt w-full" disabled={busy}>{busy ? <Spinner /> : 'حفظ'}</button>
        </form>
      </Sheet>
    </div>
  );
}
