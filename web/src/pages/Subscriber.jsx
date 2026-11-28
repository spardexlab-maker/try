import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, Wifi, Bus, Droplet, Dumbbell, Box, LogOut, Megaphone, AlertTriangle, CheckCircle2, History } from 'lucide-react';
import { api, session } from '../lib/api';
import { iqd, monthName, timeAgo, STATUS } from '../lib/format';
import { Logo, Aurora, Sheet, Field, Spinner, Empty, Skeleton, useAsync, useToast, AnimatedNumber, ease } from '../ui';
import { PayFlow } from '../ui/PayFlow';

const ICONS = { generator: Zap, internet: Wifi, school_line: Bus, water: Droplet, gym: Dumbbell, other: Box };
const GRAD = { generator: 'from-volt-500/30 via-volt-500/5', internet: 'from-sky-500/30 via-sky-500/5', school_line: 'from-mint-500/30 via-mint-500/5', water: 'from-cyan-500/30 via-cyan-500/5', gym: 'from-rose-500/30 via-rose-500/5', other: 'from-slate-500/30 via-slate-500/5' };

export default function SubscriberApp() {
  const home = useAsync(() => api('/s/home'), []);
  const [pay, setPay] = useState(null);
  const [report, setReport] = useState(null);
  const nav = useNavigate();
  const user = session.get()?.user;
  const d = home.data;
  const unpaid = d ? d.invoices.filter((i) => i.status !== 'paid') : [];
  const due = unpaid.reduce((s, i) => s + i.amount - i.paid, 0);

  return (
    <div className="mx-auto min-h-screen max-w-lg px-4 pb-16">
      <Aurora />
      <header className="flex items-center justify-between py-4">
        <Logo size={32} />
        <button onClick={() => { session.clear(); nav('/'); }} className="grid h-9 w-9 place-items-center rounded-full bg-white/5" aria-label="خروج"><LogOut size={16} /></button>
      </header>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ease }}
        className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-mint-500/30 via-ink-800 to-volt-500/20 p-6">
        <motion.div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-mint-400/30 blur-3xl" animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 5, repeat: Infinity }} />
        <p className="relative text-sm text-slate-300">هلا {user?.name} 👋</p>
        <p className="relative mt-3 text-sm text-slate-400">المطلوب منك</p>
        <p className="relative font-display text-4xl font-bold"><AnimatedNumber value={due} /> <span className="text-base">د.ع</span></p>
        <p className="relative mt-1 text-xs text-slate-400">{unpaid.length ? `${unpaid.length} فاتورة غير مدفوعة` : 'كل فواتيرك مدفوعة ✨'}</p>
      </motion.div>

      {!d ? <div className="mt-5 space-y-3"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
        : d.subscriptions.length === 0 ? <div className="mt-5"><Empty icon={Zap} title="ماكو اشتراكات مرتبطة برقمك" text="اطلب من صاحب المولدة أو الخدمة يسجل رقمك، وراح تظهر هنا تلقائياً." /></div>
        : (
          <>
            <p className="mb-3 mt-7 font-display font-bold">اشتراكاتي</p>
            <div className="space-y-4">
              {d.subscriptions.map((s, i) => {
                const I = ICONS[s.kind] || Box;
                const inv = d.invoices.filter((x) => x.subscriber_id === s.id);
                const current = inv[0];
                return (
                  <motion.div key={s.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08, ease }}
                    className={`relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-bl ${GRAD[s.kind]} to-ink-900 p-5`}>
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><I size={22} /></div>
                      <div className="flex-1"><p className="font-display font-bold">{s.provider_name}</p><p className="text-xs text-slate-400">{s.units} {s.unit_label}{s.line === 'ذهبي' ? ' · خط ذهبي' : ''}</p></div>
                      <button onClick={() => setReport(s)} className="chip bg-white/10 text-slate-200"><AlertTriangle size={12} /> بلاغ</button>
                    </div>
                    {current && (
                      <div className="mt-4 flex items-center justify-between rounded-2xl bg-black/20 p-4">
                        <div><p className="text-xs text-slate-400">{monthName(current.period)}</p><p className="font-display text-2xl font-bold num">{iqd(current.status === 'paid' ? current.amount : current.amount - current.paid)}</p>
                          <span className={`chip mt-1 ${STATUS[current.status].c}`}>{STATUS[current.status].t}</span></div>
                        {current.status !== 'paid' ? <button onClick={() => setPay(current)} className="btn-primary">ادفع</button> : <CheckCircle2 className="text-mint-300" size={32} />}
                      </div>
                    )}
                    {inv.length > 1 && (
                      <details className="mt-3 text-sm">
                        <summary className="flex cursor-pointer items-center gap-1 text-slate-400"><History size={14} /> السجل</summary>
                        <div className="mt-2 space-y-1">
                          {inv.slice(1).map((x) => (
                            <div key={x.id} className="flex items-center justify-between rounded-xl bg-black/10 px-3 py-2">
                              <span>{monthName(x.period)}</span>
                              <span className="flex items-center gap-2"><span className="num">{iqd(x.amount)}</span><span className={`chip ${STATUS[x.status].c}`}>{STATUS[x.status].t}</span>
                                {x.status !== 'paid' && <button onClick={() => setPay(x)} className="text-mint-300 underline">ادفع</button>}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                  </motion.div>
                );
              })}
            </div>
            {d.announcements.length > 0 && <>
              <p className="mb-3 mt-7 flex items-center gap-2 font-display font-bold"><Megaphone size={16} className="text-volt-300" /> إعلانات</p>
              <div className="space-y-3">
                {d.announcements.map((a) => (
                  <div key={a.id} className="card !p-4">
                    <div className="flex justify-between"><p className="font-semibold">{a.title}</p><span className="text-xs text-slate-500">{timeAgo(a.created_at)}</span></div>
                    <p className="text-xs text-slate-500">{a.provider_name}</p>
                    {a.body && <p className="mt-2 text-sm leading-7 text-slate-300">{a.body}</p>}
                  </div>
                ))}
              </div>
            </>}
          </>
        )}

      <Sheet open={!!pay} onClose={() => setPay(null)} title={pay ? `دفع ${iqd(pay.amount - pay.paid)}` : ''}>
        {pay && <PayFlow gateways={d.gateways} amount={pay.amount - pay.paid} start={(method) => api(`/public/invoice/${pay.code}/pay`, { method: 'POST', body: { method } })} />}
      </Sheet>
      <ReportSheet sub={report} onClose={() => setReport(null)} />
    </div>
  );
}

function ReportSheet({ sub, onClose }) {
  const [kind, setKind] = useState('انقطاع');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const send = async () => {
    setBusy(true);
    try { await api('/s/reports', { method: 'POST', body: { subscriber_id: sub.id, kind, note } }); toast('وصل البلاغ لصاحب الخدمة'); setNote(''); onClose(); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <Sheet open={!!sub} onClose={onClose} title="بلاغ">
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">{['انقطاع', 'ضعف', 'أخرى'].map((k) => <button key={k} onClick={() => setKind(k)} className={`rounded-2xl border py-3 text-sm ${kind === k ? 'border-rose-400 bg-rose-400/10' : 'border-white/10'}`}>{k}</button>)}</div>
        <Field label="ملاحظة"><textarea className="input h-24" value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثلاً: الخط طافي من ساعتين" /></Field>
        <button onClick={send} disabled={busy} className="btn-primary w-full">{busy ? <Spinner /> : 'إرسال'}</button>
      </div>
    </Sheet>
  );
}
