import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Banknote, MessageCircle, MapPin, PartyPopper, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { iqd, monthName, currentPeriod } from '../../lib/format';
import { Empty, Skeleton, useAsync, useToast } from '../../ui';
import { PageHead } from './ProviderApp';
import { CashSheet } from './Invoices';

// وضع الجابي: المتأخرين مرتّبين حسب العنوان + تذكير واتساب
export default function Collect() {
  const period = currentPeriod();
  const list = useAsync(() => Promise.all([api(`/p/invoices?period=${period}&status=open`), api('/p/reminders')]), []);
  const [cash, setCash] = useState(null);
  const [q, setQ] = useState('');
  const [sentIds, setSent] = useState(new Set());
  const toast = useToast();
  const [rows, reminders] = list.data || [[], []];
  const links = useMemo(() => Object.fromEntries(reminders.map((r) => [r.id, r.link])), [reminders]);
  const filtered = rows.filter((r) => !q || r.name.includes(q) || (r.address || '').includes(q));
  const groups = filtered.reduce((g, r) => { const k = (r.address || 'بدون عنوان').split('—')[0].trim(); (g[k] ||= []).push(r); return g; }, {});
  const due = filtered.reduce((s, r) => s + r.amount - r.paid, 0);

  const remind = (id) => { window.open(links[id], '_blank'); setSent(new Set([...sentIds, id])); };

  return (
    <div>
      <PageHead title="الجباية" sub={`${monthName(period)} · ${rows.length} متأخر · ${iqd(due)}`} />
      <div className="relative mb-5">
        <Search size={18} className="absolute right-4 top-3.5 text-slate-500" />
        <input className="input pr-11" placeholder="ابحث بالاسم أو الزقاق…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {list.loading && !list.data ? <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
        : rows.length === 0 ? <Empty icon={PartyPopper} title="الكل دافع! 🎉" text="ماكو أي فاتورة متأخرة لهذا الشهر." />
        : Object.entries(groups).map(([area, items]) => (
          <div key={area} className="mb-6">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-400"><MapPin size={14} /> {area} <span className="num">({items.length})</span></p>
            <div className="grid gap-3 sm:grid-cols-2">
              <AnimatePresence>
                {items.map((r) => (
                  <motion.div layout key={r.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: 80 }} className="card !p-4">
                    <div className="flex items-start justify-between">
                      <div><p className="font-semibold">{r.name}</p><p className="text-xs text-slate-500">{r.address}</p></div>
                      <p className="font-display text-lg font-bold num">{iqd(r.amount - r.paid)}</p>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button onClick={() => setCash(r)} className="btn-primary !py-2.5 text-sm"><Banknote size={16} /> استلمت</button>
                      <button onClick={() => (links[r.id] ? remind(r.id) : toast('ماكو رقم هاتف لهذا المشترك', 'err'))}
                        className={`btn !py-2.5 text-sm ${sentIds.has(r.id) ? 'bg-white/5 text-slate-400' : 'bg-[#25D366]/15 text-[#5ee08f] hover:bg-[#25D366]/25'}`}>
                        <MessageCircle size={16} /> {sentIds.has(r.id) ? 'أُرسل' : 'ذكّره'}
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        ))}
      <CashSheet inv={cash} onClose={() => setCash(null)} onDone={() => { setCash(null); list.reload(); }} />
    </div>
  );
}
