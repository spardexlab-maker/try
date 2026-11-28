import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Receipt, Printer, Zap, Banknote, Share2, CalendarDays, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { iqd, monthName, currentPeriod, STATUS } from '../../lib/format';
import { Sheet, Field, Spinner, Empty, Skeleton, useAsync, useToast } from '../../ui';
import { useProvider, PageHead } from './ProviderApp';
import { PrintSheet, ReceiptCard } from './Receipts';

const FILTERS = [['all', 'الكل'], ['unpaid', 'غير مدفوع'], ['partial', 'جزئي'], ['paid', 'مدفوع']];

export default function Invoices() {
  const { provider, reloadMe } = useProvider();
  const [period, setPeriod] = useState(currentPeriod());
  const [filter, setFilter] = useState('all');
  const list = useAsync(() => api(`/p/invoices?period=${period}`), [period]);
  const [gen, setGen] = useState(false);
  const [cash, setCash] = useState(null);
  const [view, setView] = useState(null);
  const toast = useToast();
  const all = list.data || [];
  const rows = filter === 'all' ? all : all.filter((i) => i.status === filter);
  const totals = all.reduce((t, i) => ({ billed: t.billed + i.amount, paid: t.paid + i.paid }), { billed: 0, paid: 0 });

  const share = async (inv) => {
    const url = `${location.origin}/i/${inv.code}`;
    const text = `وصل ${provider.name} — ${monthName(inv.period)}: ${iqd(inv.amount - inv.paid)}\nادفع من هنا: ${url}`;
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else { navigator.clipboard?.writeText(text); toast('تم نسخ رابط الدفع'); }
  };

  return (
    <div>
      <div className="no-print">
        <PageHead title="الفواتير" sub={monthName(period)}
          action={<div className="flex flex-wrap gap-2">
            <label className="btn-ghost !py-2.5 text-sm"><CalendarDays size={16} /><input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} className="bg-transparent outline-none [color-scheme:dark]" /></label>
            {all.length > 0 && <button onClick={() => window.print()} className="btn-ghost !py-2.5 text-sm"><Printer size={16} /> طباعة الوصولات</button>}
            <button onClick={() => setGen(true)} className="btn-primary !py-2.5 text-sm"><Zap size={16} /> إصدار فواتير الشهر</button>
          </div>} />

        {all.length > 0 && (
          <div className="mb-5 grid grid-cols-3 gap-3">
            {[['المفوتر', totals.billed, ''], ['المحصّل', totals.paid, 'text-mint-300'], ['الباقي', totals.billed - totals.paid, 'text-rose-300']].map(([t, v, c]) => (
              <div key={t} className="card !p-4"><p className="text-xs text-slate-400">{t}</p><p className={`mt-1 font-display text-lg font-bold num sm:text-xl ${c}`}>{iqd(v)}</p></div>
            ))}
          </div>
        )}

        <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
          {FILTERS.map(([k, t]) => (
            <button key={k} onClick={() => setFilter(k)} className={`relative shrink-0 rounded-full px-4 py-2 text-sm ${filter === k ? 'text-ink-950' : 'text-slate-300 glass'}`}>
              {filter === k && <motion.span layoutId="flt" className="absolute inset-0 -z-10 rounded-full bg-mint-400" />}
              {t} <span className="num opacity-70">({k === 'all' ? all.length : all.filter((i) => i.status === k).length})</span>
            </button>
          ))}
        </div>

        {list.loading && !list.data ? <div className="space-y-2">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          : all.length === 0 ? <Empty icon={Receipt} title={`ماكو فواتير ل${monthName(period)}`} text="اضغط «إصدار فواتير الشهر» وكل المشتركين ياخذون وصل بضغطة وحدة." action={<button onClick={() => setGen(true)} className="btn-primary"><Sparkles size={16} /> إصدار الآن</button>} />
          : (
            <div className="card !p-2">
              <AnimatePresence initial={false}>
                {rows.map((inv, i) => (
                  <motion.div layout key={inv.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.015, 0.3) }}
                    className="flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-white/[0.04]">
                    <button onClick={() => setView(inv)} className="min-w-0 flex-1 text-right">
                      <p className="truncate font-semibold">{inv.name}</p>
                      <p className="truncate text-xs text-slate-500">{inv.address} · {inv.units} {provider.unit_label}</p>
                    </button>
                    <div className="text-left">
                      <p className="text-sm font-bold num">{iqd(inv.amount)}</p>
                      <span className={`chip ${STATUS[inv.status].c}`}>{STATUS[inv.status].t}{inv.status === 'partial' && <span className="num"> · {iqd(inv.paid)}</span>}</span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => share(inv)} className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 hover:bg-white/10" aria-label="مشاركة"><Share2 size={15} /></button>
                      {inv.status !== 'paid' && <button onClick={() => setCash(inv)} className="grid h-9 w-9 place-items-center rounded-xl bg-mint-400/15 text-mint-300 hover:bg-mint-400/25" aria-label="دفع نقدي"><Banknote size={15} /></button>}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
      </div>

      <PrintSheet invoices={all.filter((i) => i.status !== 'paid')} provider={provider} />
      <GenerateSheet open={gen} onClose={() => setGen(false)} period={period} provider={provider} onDone={(n) => { setGen(false); toast(n ? `تم إصدار ${n} فاتورة ⚡` : 'كل المشتركين عندهم فاتورة لهذا الشهر'); list.reload(); reloadMe(); }} />
      <CashSheet inv={cash} onClose={() => setCash(null)} onDone={() => { setCash(null); list.reload(); }} />
      <Sheet open={!!view} onClose={() => setView(null)} title="الوصل">{view && <ReceiptCard inv={view} provider={provider} />}</Sheet>
    </div>
  );
}

function GenerateSheet({ open, onClose, period, provider, onDone }) {
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const go = async () => {
    setBusy(true);
    try { const r = await api('/p/invoices/generate', { method: 'POST', body: { period, unit_price: Number(price) || undefined } }); onDone(r.created); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <Sheet open={open} onClose={onClose} title={`فواتير ${monthName(period)}`}>
      <div className="space-y-4">
        <Field label={`سعر ال${provider.unit_label} لهذا الشهر`} hint={`الحالي: ${iqd(provider.unit_price)} — اتركه فارغ إذا ما تغيّر`}>
          <input className="input num text-lg" inputMode="numeric" placeholder={String(provider.unit_price)} value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <p className="rounded-2xl bg-white/5 p-3 text-sm text-slate-400">راح تنطلع فاتورة لكل مشترك فعّال ما عنده فاتورة لهذا الشهر. المشتركين اللي سعرهم ثابت ياخذون سعرهم.</p>
        <button onClick={go} disabled={busy} className="btn-primary w-full">{busy ? <Spinner /> : <><Zap size={18} /> إصدار</>}</button>
      </div>
    </Sheet>
  );
}

export function CashSheet({ inv, onClose, onDone }) {
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const due = inv ? inv.amount - inv.paid : 0;
  const go = async () => {
    setBusy(true);
    try { await api(`/p/invoices/${inv.id}/cash`, { method: 'POST', body: { amount: Number(amount) || due } }); toast(`تم تسجيل ${iqd(Number(amount) || due)} ✅`); setAmount(''); onDone(); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <Sheet open={!!inv} onClose={onClose} title="استلام نقدي">
      {inv && <div className="space-y-4">
        <div className="rounded-2xl bg-white/5 p-4"><p className="font-semibold">{inv.name}</p><p className="text-sm text-slate-400">{monthName(inv.period)} · المتبقي <b className="text-white num">{iqd(due)}</b></p></div>
        <Field label="المبلغ المستلم" hint="اتركه فارغ للمبلغ الكامل"><input className="input num text-lg" inputMode="numeric" placeholder={String(due)} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <div className="grid grid-cols-3 gap-2">{[due, Math.round(due / 2 / 250) * 250, 10000].filter((x, i, a) => x > 0 && x <= due && a.indexOf(x) === i).map((x) => <button key={x} onClick={() => setAmount(String(x))} className="btn-ghost !py-2 text-sm num">{x.toLocaleString('en')}</button>)}</div>
        <button onClick={go} disabled={busy} className="btn-primary w-full">{busy ? <Spinner /> : 'تأكيد الاستلام'}</button>
      </div>}
    </Sheet>
  );
}
