import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, Phone, MapPin, Pencil, Trash2, Users, ListPlus, Star } from 'lucide-react';
import { api } from '../../lib/api';
import { iqd, localPhone } from '../../lib/format';
import { Sheet, Field, Spinner, Empty, Skeleton, useAsync, useToast } from '../../ui';
import { useProvider, PageHead } from './ProviderApp';

export default function Subscribers() {
  const { provider, isOwner, plan } = useProvider();
  const [q, setQ] = useState('');
  const list = useAsync(() => api(`/p/subscribers?q=${encodeURIComponent(q)}`), [q]);
  const [edit, setEdit] = useState(null);
  const [bulk, setBulk] = useState(false);
  const toast = useToast();
  const subs = list.data || [];
  const price = (s) => s.custom_price ?? Math.round(s.units * provider.unit_price);

  const remove = async (s) => {
    if (!confirm(`حذف ${s.name}؟ سيتم حذف فواتيره أيضاً.`)) return;
    try { await api(`/p/subscribers/${s.id}`, { method: 'DELETE' }); toast('تم الحذف'); list.reload(); } catch (e) { toast(e.message, 'err'); }
  };

  return (
    <div>
      <PageHead title="المشتركين" sub={`${subs.length} مشترك · الحد ${plan.maxSubscribers.toLocaleString('en')}`}
        action={isOwner && <div className="flex gap-2">
          <button onClick={() => setBulk(true)} className="btn-ghost !py-2.5 text-sm"><ListPlus size={16} /> إضافة جماعية</button>
          <button onClick={() => setEdit({ units: 1, line: 'عادي' })} className="btn-primary !py-2.5 text-sm"><Plus size={16} /> مشترك جديد</button>
        </div>} />
      <div className="relative mb-5">
        <Search size={18} className="absolute right-4 top-3.5 text-slate-500" />
        <input className="input pr-11" placeholder="ابحث بالاسم أو الرقم أو الزقاق…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {list.loading && !list.data ? <div className="space-y-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
        : subs.length === 0 ? <Empty icon={Users} title="ماكو مشتركين بعد" text="ضيف أول مشترك، أو الصق قائمة من دفترك القديم بالإضافة الجماعية." action={isOwner && <button onClick={() => setBulk(true)} className="btn-primary">إضافة جماعية</button>} />
        : (
          <div className="grid gap-3 lg:grid-cols-2">
            <AnimatePresence>
              {subs.map((s, i) => (
                <motion.div layout key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: Math.min(i * 0.02, 0.4) }}
                  className={`card flex items-center gap-4 !p-4 ${!s.active ? 'opacity-50' : ''}`}>
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-mint-400/20 to-volt-400/10 font-display text-lg font-bold text-mint-200">{s.name.trim()[0]}</div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-semibold">{s.name} {s.line === 'ذهبي' && <Star size={13} className="fill-volt-400 text-volt-400" />}</p>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-400">
                      {s.phone && <span className="flex items-center gap-1 num" dir="ltr"><Phone size={11} />{localPhone(s.phone)}</span>}
                      {s.address && <span className="flex items-center gap-1"><MapPin size={11} />{s.address}</span>}
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold num">{s.units} {provider.unit_label}</p>
                    <p className="text-xs text-slate-400 num">{iqd(price(s))}</p>
                    {s.debt > 0 && <span className="chip mt-1 bg-rose-400/15 text-rose-300 num">دين {iqd(s.debt)}</span>}
                  </div>
                  {isOwner && <div className="flex flex-col gap-1">
                    <button onClick={() => setEdit(s)} className="grid h-8 w-8 place-items-center rounded-xl bg-white/5 hover:bg-white/10" aria-label="تعديل"><Pencil size={14} /></button>
                    <button onClick={() => remove(s)} className="grid h-8 w-8 place-items-center rounded-xl bg-white/5 text-rose-300 hover:bg-rose-400/10" aria-label="حذف"><Trash2 size={14} /></button>
                  </div>}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

      <EditSheet sub={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); list.reload(); }} unit={provider.unit_label} />
      <BulkSheet open={bulk} onClose={() => setBulk(false)} onDone={() => { setBulk(false); list.reload(); }} />
    </div>
  );
}

function EditSheet({ sub, onClose, onSaved, unit }) {
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const v = { ...sub, ...f };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const close = () => { setF({}); onClose(); };
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const body = { ...v, phone: v.phone || '' };
      if (sub.id) await api(`/p/subscribers/${sub.id}`, { method: 'PUT', body }); else await api('/p/subscribers', { method: 'POST', body });
      toast(sub.id ? 'تم التعديل' : 'تمت الإضافة ✅'); setF({}); onSaved();
    } catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <Sheet open={!!sub} onClose={close} title={sub?.id ? 'تعديل مشترك' : 'مشترك جديد'}>
      {sub && <form onSubmit={save} className="space-y-4">
        <Field label="الاسم"><input className="input" required value={v.name || ''} onChange={set('name')} autoFocus /></Field>
        <Field label="رقم الهاتف (للواتساب)"><input className="input num" dir="ltr" inputMode="tel" placeholder="07XX XXX XXXX" value={v.phone && v.phone.startsWith('964') ? localPhone(v.phone) : v.phone || ''} onChange={set('phone')} /></Field>
        <Field label="العنوان"><input className="input" placeholder="زقاق / دار" value={v.address || ''} onChange={set('address')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`عدد ال${unit}`}><input className="input num" inputMode="decimal" value={v.units ?? ''} onChange={set('units')} /></Field>
          <Field label="نوع الخط"><select className="input" value={v.line || 'عادي'} onChange={set('line')}><option className="bg-ink-900">عادي</option><option className="bg-ink-900">ذهبي</option></select></Field>
        </div>
        <Field label="سعر ثابت شهري (اختياري)" hint="يتجاهل سعر الوحدة إذا كتبته"><input className="input num" inputMode="numeric" value={v.custom_price ?? ''} onChange={set('custom_price')} /></Field>
        {sub.id && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!v.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="accent-mint-400" /> مشترك فعّال</label>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'حفظ'}</button>
      </form>}
    </Sheet>
  );
}

// لصق قائمة: كل سطر = الاسم، الهاتف، عدد الوحدات، العنوان
function BulkSheet({ open, onClose, onDone }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const toast = useToast();
  const rows = text.split('\n').map((l) => l.split(/[,،\t]/).map((x) => x.trim())).filter((r) => r[0]);
  const go = async () => {
    setBusy(true); let ok = 0;
    for (let i = 0; i < rows.length; i++) {
      const [name, phone, units, address] = rows[i];
      try { await api('/p/subscribers', { method: 'POST', body: { name, phone: /\d{10}/.test(phone || '') ? phone : '', units: Number(units) || 1, address } }); ok++; }
      catch (e) { if (e.status === 402) { toast(e.message, 'err'); break; } }
      setProgress(((i + 1) / rows.length) * 100);
    }
    toast(`تمت إضافة ${ok} مشترك`); setBusy(false); setText(''); setProgress(0); onDone();
  };
  return (
    <Sheet open={open} onClose={onClose} title="إضافة جماعية" wide>
      <p className="mb-3 text-sm text-slate-400">الصق من دفترك أو Excel — كل سطر: <b className="text-slate-200">الاسم، الهاتف، عدد الأمبيرات، العنوان</b></p>
      <textarea className="input h-48 font-mono text-sm" placeholder={'أبو حيدر، 07701234567، 5، زقاق 3\nأم زينب، 07801234567، 10، زقاق 1'} value={text} onChange={(e) => setText(e.target.value)} />
      {busy && <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5"><motion.div className="h-full bg-mint-400" animate={{ width: `${progress}%` }} /></div>}
      <button onClick={go} disabled={!rows.length || busy} className="btn-primary mt-4 w-full">{busy ? <Spinner /> : `إضافة ${rows.length} مشترك`}</button>
    </Sheet>
  );
}
