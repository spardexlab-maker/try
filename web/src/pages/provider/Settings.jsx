import { useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Check, UserPlus, Trash2, Store, Phone } from 'lucide-react';
import { api } from '../../lib/api';
import { iqd, localPhone } from '../../lib/format';
import { Sheet, Field, Spinner, useAsync, useToast } from '../../ui';
import { PayFlow } from '../../ui/PayFlow';
import { useProvider, PageHead } from './ProviderApp';

export default function SettingsPage() {
  const { provider, plan, reloadMe, gateways } = useProvider();
  const meta = useAsync(() => api('/meta'), []);
  const collectors = useAsync(() => api('/p/collectors'), []);
  const [f, setF] = useState(provider);
  const [busy, setBusy] = useState(false);
  const [buy, setBuy] = useState(null);
  const [months, setMonths] = useState(1);
  const [col, setCol] = useState(null);
  const toast = useToast();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const daysLeft = provider.plan_until ? Math.ceil((new Date(provider.plan_until) - Date.now()) / 864e5) : 0;

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api('/p/settings', { method: 'PUT', body: f }); toast('تم الحفظ'); reloadMe(); } catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };
  const addCol = async (e) => {
    e.preventDefault();
    try { await api('/p/collectors', { method: 'POST', body: col }); toast('تمت إضافة الجابي — يدخل برقمه وكلمة المرور'); setCol(null); collectors.reload(); } catch (err) { toast(err.message, 'err'); }
  };
  const plans = meta.data ? Object.entries(meta.data.plans).filter(([, p]) => p.price > 0) : [];
  const price = (p) => Math.round((p.price * months * (months === 12 ? 0.8 : months === 3 ? 0.9 : 1)) / 250) * 250;

  return (
    <div>
      <PageHead title="الإعدادات" />
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          {/* الخطة */}
          <div className="card relative overflow-hidden">
            <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-volt-400/15 blur-3xl" />
            <div className="relative flex items-center justify-between">
              <div><p className="flex items-center gap-2 font-display text-lg font-bold"><Crown size={18} className="text-volt-300" /> خطتك: {plan.name}</p>
                <p className="text-sm text-slate-400">{daysLeft > 0 ? `فعّالة لمدة ${daysLeft} يوم` : 'منتهية'}</p></div>
            </div>
            <div className="relative mt-5 flex gap-2 rounded-2xl bg-white/5 p-1 text-sm">
              {[[1, 'شهر'], [3, '3 أشهر −10%'], [12, 'سنة −20%']].map(([m, t]) => (
                <button key={m} onClick={() => setMonths(m)} className={`relative flex-1 rounded-xl py-2 ${months === m ? 'text-ink-950' : 'text-slate-300'}`}>
                  {months === m && <motion.span layoutId="months" className="absolute inset-0 -z-10 rounded-xl bg-volt-400" />}{t}
                </button>
              ))}
            </div>
            <div className="relative mt-4 grid gap-3 sm:grid-cols-3">
              {plans.map(([k, p]) => (
                <motion.div whileHover={{ y: -4 }} key={k} className={`rounded-2xl border p-4 ${provider.plan === k ? 'border-mint-400/50 bg-mint-400/5' : 'border-white/10 bg-white/[0.03]'}`}>
                  <p className="font-semibold">{p.name}</p>
                  <p className="mt-1 font-display text-xl font-bold num">{iqd(price(p))}</p>
                  <p className="text-xs text-slate-400">حتى {p.maxSubscribers.toLocaleString('en')} مشترك{p.collectors ? ' · جباة' : ''}</p>
                  <button onClick={() => setBuy([k, p])} className={`${provider.plan === k ? 'btn-primary' : 'btn-ghost'} mt-3 w-full !py-2 text-sm`}>{provider.plan === k ? 'تجديد' : 'اشترك'}</button>
                </motion.div>
              ))}
            </div>
          </div>

          <form onSubmit={save} className="card space-y-4">
            <p className="flex items-center gap-2 font-display text-lg font-bold"><Store size={18} className="text-mint-300" /> معلومات الخدمة</p>
            <Field label="الاسم"><input className="input" value={f.name || ''} onChange={set('name')} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="المحافظة"><select className="input" value={f.governorate} onChange={set('governorate')}>{meta.data?.governorates.map((g) => <option key={g} className="bg-ink-900">{g}</option>)}</select></Field>
              <Field label="المنطقة"><input className="input" value={f.area || ''} onChange={set('area')} /></Field>
              <Field label="اسم الوحدة"><input className="input" value={f.unit_label || ''} onChange={set('unit_label')} /></Field>
              <Field label="سعر الوحدة (د.ع)"><input className="input num" inputMode="numeric" value={f.unit_price || ''} onChange={set('unit_price')} /></Field>
            </div>
            <Field label="رقم محفظة زين كاش لاستلام المدفوعات" hint="تُحوَّل لك مدفوعات المشتركين أسبوعياً"><input className="input num" dir="ltr" value={f.zaincash_msisdn || ''} onChange={set('zaincash_msisdn')} placeholder="07XX XXX XXXX" /></Field>
            <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'حفظ'}</button>
          </form>
        </div>

        <div className="lg:col-span-2">
          <div className="card">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-lg font-bold">الجباة</p>
              <button onClick={() => setCol({})} className="btn-ghost !px-3 !py-2 text-sm"><UserPlus size={16} /> إضافة</button>
            </div>
            {!plan.collectors && <p className="mb-3 rounded-2xl bg-volt-400/10 p-3 text-sm text-volt-200">الجباة متاحين بخطة «احترافي».</p>}
            <div className="space-y-2">
              {(collectors.data || []).map((c) => (
                <div key={c.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] p-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-mint-400/10 font-bold text-mint-300">{c.name[0]}</div>
                  <div className="flex-1"><p className="font-semibold">{c.name}</p><p className="text-xs text-slate-500 num" dir="ltr">{localPhone(c.phone)}</p></div>
                  <div className="text-left"><p className="text-xs text-slate-400">هذا الشهر</p><p className="text-sm font-bold num">{iqd(c.collected)}</p></div>
                  <button onClick={async () => { if (confirm('حذف الجابي؟')) { await api(`/p/collectors/${c.id}`, { method: 'DELETE' }); collectors.reload(); } }} className="text-slate-500 hover:text-rose-300" aria-label="حذف"><Trash2 size={15} /></button>
                </div>
              ))}
              {collectors.data?.length === 0 && <p className="text-sm text-slate-500">ماكو جباة بعد.</p>}
            </div>
          </div>
        </div>
      </div>

      <Sheet open={!!buy} onClose={() => setBuy(null)} title={buy ? `خطة ${buy[1].name} — ${iqd(price(buy[1]))}` : ''}>
        {buy && <PayFlow gateways={gateways} feeNote={false} start={(method) => api('/p/plan/checkout', { method: 'POST', body: { plan: buy[0], months, method } })} />}
      </Sheet>
      <Sheet open={!!col} onClose={() => setCol(null)} title="جابي جديد">
        {col && <form onSubmit={addCol} className="space-y-4">
          <Field label="الاسم"><input className="input" required value={col.name || ''} onChange={(e) => setCol({ ...col, name: e.target.value })} /></Field>
          <Field label="رقم الهاتف"><div className="relative"><Phone size={16} className="absolute right-4 top-3.5 text-slate-500" /><input className="input pr-10 num" dir="ltr" required value={col.phone || ''} onChange={(e) => setCol({ ...col, phone: e.target.value })} /></div></Field>
          <Field label="كلمة المرور"><input className="input" type="password" minLength={6} required value={col.password || ''} onChange={(e) => setCol({ ...col, password: e.target.value })} /></Field>
          <button className="btn-primary w-full">إضافة</button>
        </form>}
      </Sheet>
    </div>
  );
}
