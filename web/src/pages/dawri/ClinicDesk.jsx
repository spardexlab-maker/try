import { useEffect, useState } from 'react';
import { useNavigate, NavLink, Routes, Route } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, SkipForward, UserPlus, MessageCircle, Monitor, Link2, LogOut, Power, Undo2, X, ListOrdered, BarChart3, Settings, Globe, Crown, Trash2 } from 'lucide-react';
import { api, session } from '../../lib/api';
import { iqd, localPhone } from '../../lib/format';
import { etaText } from '../../lib/useClinicStream';
import { Logo, Aurora, Sheet, Field, Spinner, Stat, Bars, useAsync, useToast, ease } from '../../ui';
import { PayFlow } from '../../ui/PayFlow';

export default function ClinicDesk() {
  const me = useAsync(() => api('/q/me'), []);
  const nav = useNavigate();
  if (!me.data) return <div className="grid min-h-screen place-items-center"><Spinner className="!h-8 !w-8 text-sky-300" /></div>;
  const { clinic, plan, role } = me.data;
  const isDoctor = role === 'doctor';
  const tabs = [['', 'الطابور', ListOrdered], ...(isDoctor ? [['stats', 'الإحصائيات', BarChart3], ['settings', 'الإعدادات', Settings]] : [])];
  const daysLeft = clinic.plan_until ? Math.ceil((new Date(clinic.plan_until) - Date.now()) / 864e5) : 0;

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 pb-10">
      <Aurora />
      <header className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div className="flex items-center gap-3"><Logo withText={false} /><div><p className="font-display font-bold leading-tight">{clinic.name}</p><p className="text-xs text-slate-400">{session.get()?.user.name} · {isDoctor ? 'الطبيب' : 'السكرتارية'}</p></div></div>
        <div className="flex items-center gap-2">
          <nav className="flex rounded-2xl bg-white/5 p-1">
            {tabs.map(([to, t, I]) => (
              <NavLink key={to} to={to} end className={({ isActive }) => `relative flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm ${isActive ? 'text-ink-950' : 'text-slate-300'}`}>
                {({ isActive }) => (<>{isActive && <motion.span layoutId="ctab" className="absolute inset-0 -z-10 rounded-xl bg-sky-300" />}<I size={16} /><span className="hidden sm:inline">{t}</span></>)}
              </NavLink>
            ))}
          </nav>
          <button onClick={() => { session.clear(); nav('/dawri'); }} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/5" aria-label="خروج"><LogOut size={16} /></button>
        </div>
      </header>
      {isDoctor && daysLeft <= 5 && <NavLink to="settings" className="mb-4 flex items-center gap-2 rounded-2xl border border-volt-400/30 bg-volt-400/10 px-4 py-3 text-sm text-volt-200"><Crown size={16} /> {daysLeft > 0 ? `اشتراك العيادة ينتهي بعد ${daysLeft} يوم` : 'اشتراك العيادة منتهي'} — جدّد الآن</NavLink>}
      <Routes>
        <Route index element={<Queue clinic={clinic} />} />
        {isDoctor && <Route path="stats" element={<Stats />} />}
        {isDoctor && <Route path="settings" element={<ClinicSettings clinic={clinic} plan={plan} reload={me.reload} />} />}
      </Routes>
    </div>
  );
}

function Queue({ clinic }) {
  const q = useAsync(() => api('/q/today'), []);
  const [f, setF] = useState({ name: '', phone: '' });
  const [busy, setBusy] = useState('');
  const [sent, setSent] = useState(new Set());
  const toast = useToast();

  // أي تغيير (حجز أونلاين مثلاً) يحدّث القائمة مباشرة
  useEffect(() => {
    const es = new EventSource(`/api/q/c/${clinic.slug}/stream`);
    let first = true;
    es.onmessage = () => { if (first) { first = false; return; } q.reload(); };
    return () => es.close();
  }, [clinic.slug]);

  const act = async (key, fn) => { setBusy(key); try { await fn(); await q.reload(); } catch (e) { toast(e.message, 'err'); } finally { setBusy(''); } };
  const add = (e) => { e.preventDefault(); act('add', async () => {
    const t = await api('/q/tickets', { method: 'POST', body: f });
    setF({ name: '', phone: '' });
    toast(`رقم ${t.number} لـ ${t.name}`);
    if (t.wa) window.open(t.wa, '_blank');
  }); };
  const wa = (t) => { window.open(t.wa, '_blank'); setSent(new Set([...sent, t.id])); };

  if (!q.data) return <div className="card h-96 animate-pulse" />;
  const { state, tickets } = q.data;
  const current = tickets.find((t) => t.status === 'called');
  const waiting = tickets.filter((t) => t.status === 'waiting');
  const others = tickets.filter((t) => ['done', 'skipped', 'cancelled'].includes(t.status)).reverse();
  const link = `${location.origin}/c/${clinic.slug}`;

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        {/* الحالي + التالي */}
        <div className="card relative overflow-hidden !p-6">
          <div className="absolute -left-20 -top-20 h-60 w-60 rounded-full bg-sky-400/15 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <button onClick={() => act('open', () => api('/q/open', { method: 'PUT', body: { is_open: !state.isOpen } }))}
              className={`chip !px-3 !py-1.5 ${state.isOpen ? 'bg-mint-400/15 text-mint-300' : 'bg-rose-400/15 text-rose-300'}`}>
              <Power size={13} /> {state.isOpen ? 'العيادة مفتوحة' : 'العيادة مغلقة — اضغط للفتح'}
            </button>
            <span className="text-sm text-slate-400">اليوم: {state.done} منتهي · {waiting.length} ينتظر</span>
          </div>
          <div className="relative mt-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-400">عند الطبيب الآن</p>
              <AnimatePresence mode="wait">
                <motion.div key={current?.id || 'none'} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ ease }}>
                  <p className="font-display text-7xl font-bold num">{current?.number ?? '—'}</p>
                  <p className="text-lg text-slate-300">{current?.name || 'ماكو أحد'}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="flex flex-col gap-2">
              <motion.button whileTap={{ scale: 0.94 }} onClick={() => act('next', () => api('/q/next', { method: 'POST' }))} disabled={!!busy || (!waiting.length && !current)}
                className="btn !rounded-3xl bg-gradient-to-l from-sky-300 to-sky-400 !px-8 !py-6 text-xl text-ink-950 shadow-[0_0_40px_-8px_rgba(56,189,248,.7)]">
                {busy === 'next' ? <Spinner /> : <>التالي <ChevronLeft size={24} /></>}
              </motion.button>
              {current && <button onClick={() => act('skip', () => api('/q/skip', { method: 'POST' }))} className="btn-ghost !py-2 text-sm"><SkipForward size={15} /> ما حضر — تخطّي</button>}
            </div>
          </div>
        </div>

        {/* إضافة مراجع */}
        <form onSubmit={add} className="card flex flex-wrap items-end gap-3">
          <div className="min-w-[8rem] flex-1"><Field label="اسم المراجع"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="اختياري" /></Field></div>
          <div className="min-w-[9rem] flex-1"><Field label="الهاتف (حتى يتابع دوره)"><input className="input num" dir="ltr" inputMode="tel" placeholder="07XX XXX XXXX" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field></div>
          <button className="btn-primary" disabled={busy === 'add'}>{busy === 'add' ? <Spinner /> : <><UserPlus size={18} /> رقم جديد</>}</button>
        </form>

        {/* المنتظرين */}
        <div className="card !p-2">
          <p className="px-3 py-2 font-display font-bold">بالانتظار ({waiting.length})</p>
          {!waiting.length && <p className="px-3 pb-4 text-sm text-slate-500">ماكو أحد بالانتظار.</p>}
          <AnimatePresence initial={false}>
            {waiting.map((t, i) => {
              const ahead = i;
              return (
                <motion.div layout key={t.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }}
                  className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-white/[0.04]">
                  <div className={`grid h-11 w-11 place-items-center rounded-xl font-display text-lg font-bold num ${i === 0 ? 'bg-volt-400/20 text-volt-200' : 'bg-white/5'}`}>{t.number}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{t.name} {t.source === 'online' && <span className="chip mr-1 bg-sky-400/15 text-sky-300">أونلاين</span>}</p>
                    <p className="text-xs text-slate-500">{t.phone ? <span dir="ltr" className="num">{localPhone(t.phone)}</span> : 'بدون رقم'} · {etaText(ahead * state.avgMinutes)}</p>
                  </div>
                  {t.wa && <button onClick={() => wa(t)} className={`grid h-9 w-9 place-items-center rounded-xl ${sent.has(t.id) ? 'bg-white/5 text-slate-500' : 'bg-[#25D366]/15 text-[#5ee08f]'}`} aria-label="واتساب" title={i <= 2 ? 'نبّهه: قرب دوره' : 'أرسل رابط المتابعة'}><MessageCircle size={16} /></button>}
                  <button onClick={() => act('c' + t.id, () => api(`/q/tickets/${t.id}/cancel`, { method: 'POST' }))} className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-rose-400/10 hover:text-rose-300" aria-label="إلغاء"><X size={16} /></button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      <div className="space-y-4 lg:col-span-2">
        <div className="card space-y-2">
          <p className="font-display font-bold">روابط العيادة</p>
          <a href={`/c/${clinic.slug}/tv`} target="_blank" rel="noreferrer" className="btn-ghost w-full justify-start"><Monitor size={18} className="text-sky-300" /> شاشة صالة الانتظار (TV)</a>
          <a href={`/c/${clinic.slug}`} target="_blank" rel="noreferrer" className="btn-ghost w-full justify-start"><Globe size={18} className="text-mint-300" /> صفحة العيادة والحجز</a>
          <button onClick={() => { navigator.clipboard?.writeText(link); toast('تم نسخ الرابط — حطه بالانستغرام والفيسبوك'); }} className="btn-ghost w-full justify-start"><Link2 size={18} className="text-volt-300" /> نسخ رابط الحجز</button>
        </div>
        <div className="card !p-2">
          <p className="px-3 py-2 font-display font-bold">سجل اليوم</p>
          <div className="max-h-96 overflow-y-auto">
            {others.map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-2xl px-3 py-2 text-sm">
                <span className="w-8 font-bold text-slate-400 num">{t.number}</span>
                <span className="flex-1 truncate">{t.name}</span>
                <span className={`chip ${t.status === 'done' ? 'bg-mint-400/10 text-mint-300' : t.status === 'skipped' ? 'bg-volt-400/10 text-volt-300' : 'bg-white/5 text-slate-500'}`}>{{ done: 'انتهى', skipped: 'ما حضر', cancelled: 'ملغي' }[t.status]}</span>
                {t.status !== 'done' && <button onClick={() => act('r' + t.id, () => api(`/q/tickets/${t.id}/recall`, { method: 'POST' }))} className="text-slate-400 hover:text-sky-300" title="إرجاع للطابور" aria-label="إرجاع"><Undo2 size={15} /></button>}
              </div>
            ))}
            {!others.length && <p className="px-3 pb-3 text-sm text-slate-500">لسه ماكو.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stats() {
  const { data } = useAsync(() => api('/q/stats'), []);
  if (!data) return <div className="card h-80 animate-pulse" />;
  const d = data.days;
  const total = d.reduce((s, x) => s + x.done, 0);
  const online = d.reduce((s, x) => s + x.online, 0);
  const avgWait = d.filter((x) => x.wait).reduce((s, x, _, a) => s + x.wait / a.length, 0);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="مراجعين (14 يوم)" value={total} />
        <Stat label="دخل الكشفيات التقريبي" value={total * (data.fee || 0)} format={iqd} tone="volt" delay={0.05} />
        <Stat label="حجوزات أونلاين" value={online} tone="sky" sub={`${total ? Math.round((online / (total || 1)) * 100) : 0}% من المراجعين`} delay={0.1} />
        <Stat label="متوسط الانتظار (دقيقة)" value={avgWait} tone="rose" sub={`${Math.round(data.avgMinutes)} دقيقة لكل مريض`} delay={0.15} />
      </div>
      <div className="card mt-4">
        <p className="mb-5 font-display text-lg font-bold">المراجعين يومياً</p>
        <Bars data={d.map((x) => ({ label: x.day.slice(8), billed: x.total, collected: x.done, expenses: 0 }))} />
      </div>
    </div>
  );
}

function ClinicSettings({ clinic, plan, reload }) {
  const meta = useAsync(() => api('/q/meta'), []);
  const secs = useAsync(() => api('/q/secretaries'), []);
  const gw = useAsync(() => api('/meta'), []);
  const [f, setF] = useState(clinic);
  const [buy, setBuy] = useState(null);
  const [months, setMonths] = useState(1);
  const [sec, setSec] = useState(null);
  const toast = useToast();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => { e.preventDefault(); try { await api('/q/settings', { method: 'PUT', body: f }); toast('تم الحفظ'); reload(); } catch (err) { toast(err.message, 'err'); } };
  const plans = meta.data ? Object.entries(meta.data.plans).filter(([, p]) => p.price) : [];
  const price = (p) => Math.round((p.price * months * (months === 12 ? 0.8 : months === 3 ? 0.9 : 1)) / 250) * 250;
  const daysLeft = clinic.plan_until ? Math.ceil((new Date(clinic.plan_until) - Date.now()) / 864e5) : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form onSubmit={save} className="card space-y-3">
        <p className="font-display text-lg font-bold">معلومات العيادة</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="اسم العيادة"><input className="input" value={f.name} onChange={set('name')} /></Field>
          <Field label="اسم الطبيب"><input className="input" value={f.doctor_name} onChange={set('doctor_name')} /></Field>
          <Field label="الاختصاص"><select className="input" value={f.specialty} onChange={set('specialty')}>{meta.data?.specialties.map((s) => <option key={s} className="bg-ink-900">{s}</option>)}</select></Field>
          <Field label="المحافظة"><select className="input" value={f.governorate} onChange={set('governorate')}>{meta.data?.governorates.map((s) => <option key={s} className="bg-ink-900">{s}</option>)}</select></Field>
          <Field label="المنطقة"><input className="input" value={f.area || ''} onChange={set('area')} /></Field>
          <Field label="الكشفية (د.ع)"><input className="input num" inputMode="numeric" value={f.fee || ''} onChange={set('fee')} /></Field>
        </div>
        <Field label="العنوان التفصيلي"><input className="input" value={f.address || ''} onChange={set('address')} /></Field>
        <Field label="أوقات الدوام"><input className="input" value={f.hours || ''} onChange={set('hours')} placeholder="يومياً 4 العصر – 10 الليل" /></Field>
        <div className="grid grid-cols-2 items-end gap-3">
          <label className="flex items-center gap-2 rounded-2xl bg-white/5 p-3 text-sm"><input type="checkbox" className="accent-sky-400" checked={!!f.online_booking} onChange={(e) => setF({ ...f, online_booking: e.target.checked })} /> الحجز من البيت</label>
          <Field label="حد الحجز الأونلاين باليوم"><input className="input num" inputMode="numeric" value={f.max_online} onChange={set('max_online')} /></Field>
        </div>
        {!plan.online && <p className="text-xs text-volt-300">الحجز الأونلاين متاح بخطة «عيادة برو».</p>}
        <button className="btn-primary w-full">حفظ</button>
      </form>

      <div className="space-y-4">
        <div className="card">
          <p className="flex items-center gap-2 font-display text-lg font-bold"><Crown size={18} className="text-volt-300" /> الاشتراك: {plan.name}</p>
          <p className="text-sm text-slate-400">{daysLeft > 0 ? `باقي ${daysLeft} يوم` : 'منتهي'}</p>
          <div className="mt-4 flex gap-2 rounded-2xl bg-white/5 p-1 text-sm">
            {[[1, 'شهر'], [3, '3 أشهر −10%'], [12, 'سنة −20%']].map(([m, t]) => <button type="button" key={m} onClick={() => setMonths(m)} className={`flex-1 rounded-xl py-2 ${months === m ? 'bg-volt-400 text-ink-950' : 'text-slate-300'}`}>{t}</button>)}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {plans.map(([k, p]) => (
              <div key={k} className={`rounded-2xl border p-3 ${clinic.plan === k ? 'border-sky-400/50 bg-sky-400/5' : 'border-white/10'}`}>
                <p className="font-semibold">{p.name}</p><p className="font-display font-bold num">{iqd(price(p))}</p>
                <p className="text-[11px] text-slate-400">{p.secretaries} سكرتير{p.online ? ' · حجز أونلاين' : ''}</p>
                <button type="button" onClick={() => setBuy([k, p])} className="btn-ghost mt-2 w-full !py-1.5 text-sm">{clinic.plan === k ? 'تجديد' : 'اشترك'}</button>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="mb-3 flex items-center justify-between"><p className="font-display text-lg font-bold">السكرتارية</p><button onClick={() => setSec({})} className="btn-ghost !px-3 !py-2 text-sm"><UserPlus size={16} /> إضافة</button></div>
          {(secs.data || []).map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-2xl bg-white/[0.03] p-3 text-sm">
              <span>{s.name} · <span dir="ltr" className="num text-slate-400">{localPhone(s.phone)}</span></span>
              <button onClick={async () => { await api(`/q/secretaries/${s.id}`, { method: 'DELETE' }); secs.reload(); }} className="text-slate-500 hover:text-rose-300" aria-label="حذف"><Trash2 size={15} /></button>
            </div>
          ))}
          {secs.data?.length === 0 && <p className="text-sm text-slate-500">السكرتير يدخل برقمه ويدير الطابور.</p>}
        </div>
      </div>

      <Sheet open={!!buy} onClose={() => setBuy(null)} title={buy ? `${buy[1].name} — ${iqd(price(buy[1]))}` : ''}>
        {buy && <PayFlow gateways={gw.data?.gateways || []} feeNote={false} start={(method) => api('/q/plan/checkout', { method: 'POST', body: { plan: buy[0], months, method } })} />}
      </Sheet>
      <Sheet open={!!sec} onClose={() => setSec(null)} title="سكرتير جديد">
        {sec && <form onSubmit={async (e) => { e.preventDefault(); try { await api('/q/secretaries', { method: 'POST', body: sec }); setSec(null); secs.reload(); toast('تمت الإضافة'); } catch (err) { toast(err.message, 'err'); } }} className="space-y-3">
          <Field label="الاسم"><input className="input" required value={sec.name || ''} onChange={(e) => setSec({ ...sec, name: e.target.value })} /></Field>
          <Field label="الهاتف"><input className="input num" dir="ltr" required value={sec.phone || ''} onChange={(e) => setSec({ ...sec, phone: e.target.value })} /></Field>
          <Field label="كلمة المرور"><input className="input" type="password" minLength={6} required value={sec.password || ''} onChange={(e) => setSec({ ...sec, password: e.target.value })} /></Field>
          <button className="btn-primary w-full">إضافة</button>
        </form>}
      </Sheet>
    </div>
  );
}
