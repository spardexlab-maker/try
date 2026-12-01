import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Users, Mail, Settings, LogOut, Search, Crown, ExternalLink, CheckCircle2, XCircle, TrendingUp, Wallet, UserPlus, Eye, Sparkles, Save, ShieldCheck } from 'lucide-react';
import { api, session } from '../../lib/api';
import { iqd, timeAgo } from '../../lib/format';
import { Aurora, AnimatedNumber, Skeleton, Sheet, Field, Spinner, useAsync, useToast, ease } from '../../ui';
import InvitationCard from '../../azima/InvitationCard';
import { KINDS } from '../../azima/texts';
import { designById } from '../../azima/designs';

const GOLD = '#d4af37';
const TABS = [['overview', 'نظرة عامة', LayoutDashboard], ['packages', 'الدعوات', Mail], ['users', 'المستخدمين', Users], ['settings', 'الأسعار والحدود', Settings]];
const TYPE = { single: 'مناسبة', bundle: 'باقة العرس', business: 'افتتاح' };
const METHOD = { zaincash: 'زين كاش', fib: 'FIB', mock: 'تجريبي', manual: 'يدوي / نقدي', cash: 'نقدي' };
const LANG = { ar: 'العربية', en: 'English', ku: 'کوردی' };

// لوحة إدارة منصة «عزيمة» — لصاحب المشروع
export default function AzimaAdmin() {
  const [tab, setTab] = useState('overview');
  const nav = useNavigate();
  const user = session.get()?.user;
  return (
    <div className="min-h-screen" style={{ background: 'radial-gradient(ellipse at top, #1a140a 0%, #07080c 50%)' }}>
      <Aurora />
      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#07080c]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold" style={{ fontFamily: '"Aref Ruqaa", serif', color: '#e8c766' }}>عزيمة</span>
            <span className="chip border border-volt-400/30 bg-volt-400/10 text-volt-200"><ShieldCheck size={13} /> لوحة الإدارة</span>
          </div>
          <nav className="no-scrollbar hidden gap-1 overflow-x-auto rounded-2xl bg-white/5 p-1 md:flex">
            {TABS.map(([k, t, I]) => (
              <button key={k} onClick={() => setTab(k)} className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm ${tab === k ? 'text-ink-950' : 'text-slate-300 hover:text-white'}`}>
                {tab === k && <motion.span layoutId="admTab" className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-l from-volt-300 to-volt-500" />}<I size={16} /> {t}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-slate-400 sm:inline">{user?.name}</span>
            <button onClick={() => { session.clear(); nav('/azima/login'); }} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/5" aria-label="خروج"><LogOut size={16} /></button>
          </div>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2 md:hidden">
          {TABS.map(([k, t, I]) => <button key={k} onClick={() => setTab(k)} className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm ${tab === k ? 'bg-volt-400 text-ink-950' : 'bg-white/5 text-slate-300'}`}><I size={15} /> {t}</button>)}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease }}>
            {tab === 'overview' && <Overview />}
            {tab === 'packages' && <Packages />}
            {tab === 'users' && <UsersTab />}
            {tab === 'settings' && <SettingsTab />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

// ── بطاقة رقم رئيسي
function Kpi({ icon: I, label, value, format = (v) => Math.round(v).toLocaleString('en-US'), sub, hero, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, ease }}
      className={`relative overflow-hidden rounded-3xl border p-5 ${hero ? 'border-volt-400/40 bg-gradient-to-bl from-volt-400/20 to-volt-400/[0.03]' : 'border-white/[0.08] bg-white/[0.04]'}`}>
      <div className="flex items-center justify-between text-sm text-slate-400"><span>{label}</span><I size={17} className={hero ? 'text-volt-300' : 'text-slate-500'} /></div>
      <p className={`mt-3 font-display font-bold tabular-nums ${hero ? 'text-4xl text-volt-100' : 'text-3xl text-white'}`}><AnimatedNumber value={value} format={format} /></p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </motion.div>
  );
}

// ── أعمدة زمنية (سلسلة واحدة) مع تلميح عند التمرير
function TimeBars({ data, field, height = 220, format = (v) => v.toLocaleString('en-US'), compact }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map((d) => d[field]));
  const ticks = compact ? [] : [0, 0.5, 1].map((k) => Math.round(max * k));
  return (
    <div className="relative" style={{ height }} onMouseLeave={() => setHover(null)}>
      {!compact && ticks.map((t) => (
        <div key={t} className="pointer-events-none absolute inset-x-0 border-t border-white/[0.06]" style={{ bottom: `${(t / max) * (height - 24) + 22}px` }}>
          <span className="absolute -top-2.5 left-0 bg-transparent text-[10px] tabular-nums text-slate-500">{format(t)}</span>
        </div>
      ))}
      <div className="absolute inset-x-0 bottom-[22px] top-0 flex items-end gap-[2px]" dir="ltr" style={{ paddingLeft: compact ? 0 : 52 }}>
        {data.map((d, i) => {
          const h = (d[field] / max) * 100;
          return (
            <div key={d.day} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)}>
              <motion.div className="w-full rounded-t-[4px]" style={{ background: GOLD, opacity: hover === null || hover === i ? 1 : 0.45, minHeight: d[field] ? 3 : 0 }}
                initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ duration: 0.8, delay: i * 0.012, ease }} />
            </div>
          );
        })}
      </div>
      {!compact && (
        <div className="absolute inset-x-0 bottom-0 flex justify-between text-[10px] text-slate-500" dir="ltr" style={{ paddingLeft: 52 }}>
          {data.filter((_, i) => i % Math.ceil(data.length / 6) === 0).map((d) => <span key={d.day}>{d.day.slice(5).replace('-', '/')}</span>)}
        </div>
      )}
      {hover !== null && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl border border-white/10 bg-[#15130f] px-3 py-2 text-xs shadow-2xl"
          style={{ left: `calc(${compact ? 0 : 52}px + (100% - ${compact ? 0 : 52}px) * ${(hover + 0.5) / data.length})`, top: 0 }}>
          <p className="text-slate-400" dir="ltr">{data[hover].day}</p>
          <p className="font-bold tabular-nums text-white">{format(data[hover][field])}</p>
        </div>
      )}
    </div>
  );
}

// ── أعمدة أفقية بعناوين مباشرة
function HBars({ rows, format = (v) => v.toLocaleString('en-US') }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={r.k}>
          <div className="mb-1 flex justify-between text-sm"><span className="text-slate-300">{r.k}</span><span className="font-semibold tabular-nums text-white">{format(r.v)}{r.note && <span className="mr-1 text-xs font-normal text-slate-500">{r.note}</span>}</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]"><motion.div className="h-full rounded-full" style={{ background: GOLD }} initial={{ width: 0 }} animate={{ width: `${(r.v / max) * 100}%` }} transition={{ duration: 0.9, delay: i * 0.06, ease }} /></div>
        </div>
      ))}
    </div>
  );
}

const Panel = ({ title, sub, children, className = '', action }) => (
  <div className={`rounded-3xl border border-white/[0.08] bg-white/[0.035] p-5 ${className}`}>
    <div className="mb-4 flex items-start justify-between gap-2"><div><p className="font-display text-lg font-bold">{title}</p>{sub && <p className="text-xs text-slate-500">{sub}</p>}</div>{action}</div>
    {children}
  </div>
);

function Overview() {
  const [days, setDays] = useState(30);
  const { data: d } = useAsync(() => api(`/az/admin/overview?days=${days}`), [days]);
  if (!d) return <div className="grid gap-4 md:grid-cols-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-32" />)}</div>;
  const conv = d.funnel[0].v ? Math.round((d.funnel[2].v / d.funnel[0].v) * 100) : 0;
  const avg = d.totals.paidPkgs ? d.revenue.total / d.totals.paidPkgs : 0;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-3xl font-bold">نظرة عامة</h1><p className="text-sm text-slate-400">أداء المنصة — الأرقام مباشرة من قاعدة البيانات</p></div>
        <div className="flex rounded-2xl bg-white/5 p-1 text-sm">
          {[7, 30, 90].map((n) => <button key={n} onClick={() => setDays(n)} className={`rounded-xl px-4 py-1.5 ${days === n ? 'bg-white text-ink-950' : 'text-slate-300'}`}>{n} يوم</button>)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="col-span-2"><Kpi hero icon={Wallet} label="إيراد هذا الشهر" value={d.revenue.month} format={iqd} sub={`اليوم: ${iqd(d.revenue.today)} · الكلي: ${iqd(d.revenue.total)}`} /></div>
        <Kpi icon={UserPlus} label="المستخدمين" value={d.totals.users} sub={`${conv}% دفعوا`} delay={0.05} />
        <Kpi icon={Crown} label="دعوات مدفوعة" value={d.totals.paidPkgs} sub={`من ${d.totals.packages} · متوسط ${iqd(avg)}`} delay={0.1} />
        <Kpi icon={CheckCircle2} label="ضيوف مؤكدين" value={d.totals.confirmed} sub={`${d.totals.rsvps} رد`} delay={0.15} />
        <Kpi icon={Users} label="مدعوين بقوائم شخصية" value={d.totals.invited} delay={0.2} />
        <Kpi icon={Eye} label="مشاهدات الدعوات" value={d.totals.views} delay={0.25} />
        <Kpi icon={Mail} label="روابط دعوات" value={d.totals.events} delay={0.3} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="الإيراد اليومي" sub={`آخر ${days} يوم — بالدينار`} className="lg:col-span-2">
          <TimeBars data={d.series} field="revenue" height={260} format={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
        </Panel>
        <Panel title="مسار التحويل" sub="من التسجيل إلى الدفع">
          <HBars rows={d.funnel.map((f, i) => ({ k: f.k, v: f.v, note: i ? `${d.funnel[0].v ? Math.round((f.v / d.funnel[0].v) * 100) : 0}%` : '' }))} />
          <p className="mt-5 rounded-2xl bg-volt-400/10 p-3 text-xs leading-6 text-volt-100">💡 كل {d.funnel[0].v ? Math.round(d.funnel[0].v / Math.max(1, d.funnel[2].v)) : '—'} مستخدمين يدفع واحد. حتى توصل 5 مليون بالشهر تحتاج تقريباً {Math.ceil(5000000 / Math.max(15000, avg || 25000))} دعوة مدفوعة.</p>
        </Panel>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[['signups', 'تسجيلات جديدة'], ['invitations', 'دعوات جديدة'], ['rsvps', 'تأكيدات حضور']].map(([f, t]) => (
          <Panel key={f} title={t} sub={`المجموع: ${d.series.reduce((s, x) => s + x[f], 0).toLocaleString('en-US')}`}><TimeBars data={d.series} field={f} height={90} compact /></Panel>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="حسب نوع المناسبة"><HBars rows={d.byKind.map((r) => ({ k: `${KINDS[r.kind]?.icon || ''} ${KINDS[r.kind]?.ar || r.kind}`, v: r.c }))} /></Panel>
        <Panel title="الإيراد حسب الباقة"><HBars rows={Object.entries(d.revenue.byType).map(([k, v]) => ({ k: TYPE[k] || k, v }))} format={iqd} />
          <p className="mb-2 mt-5 text-sm text-slate-400">حسب طريقة الدفع</p>
          <HBars rows={Object.entries(d.revenue.byMethod).map(([k, v]) => ({ k: METHOD[k] || k, v }))} format={iqd} />
        </Panel>
        <Panel title="اللغات"><HBars rows={d.byLang.map((r) => ({ k: LANG[r.lang] || r.lang, v: r.c }))} /></Panel>
      </div>

      <Panel title="أكثر التصاميم استخداماً" sub="اعرف ذوق زبائنك">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {d.topDesigns.map((t, i) => {
            const ds = designById(t.design);
            return (
              <motion.div key={t.design} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="overflow-hidden rounded-2xl border border-white/10">
                <div className="p-1.5" style={{ background: ds.palette.bg[1] }}><InvitationCard inv={{ kind: 'wedding', lang: 'ar', design: t.design, text_id: 'w2', header: 'bism', audience: 'all', fields: { groom: 'العريس', bride: 'العروس' } }} mode="mini" /></div>
                <div className="flex justify-between bg-[#121014] px-2 py-1.5 text-[11px]"><span className="truncate">{ds.palette.name}</span><b className="tabular-nums text-volt-200">{t.c}</b></div>
              </motion.div>
            );
          })}
        </div>
      </Panel>

      <Panel title="آخر المدفوعات">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="text-right text-xs text-slate-500"><th className="pb-2">الدعوة</th><th>الزبون</th><th>الباقة</th><th>الطريقة</th><th>المبلغ</th><th>الوقت</th></tr></thead>
            <tbody>
              {d.recentPayments.map((p) => (
                <tr key={p.id} className="border-t border-white/5">
                  <td className="py-2.5 font-semibold">{p.title}</td><td className="text-slate-300">{p.owner}</td><td>{TYPE[p.type]}</td>
                  <td><span className="chip bg-white/5">{METHOD[p.method] || p.method}</span>{p.note && <p className="text-[10px] text-slate-500">{p.note}</p>}</td>
                  <td className="font-bold tabular-nums text-volt-200">{iqd(p.amount)}</td><td className="text-xs text-slate-500">{timeAgo(String(p.created_at))}</td>
                </tr>
              ))}
              {!d.recentPayments.length && <tr><td colSpan={6} className="py-6 text-center text-slate-500">لسه ماكو مدفوعات</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function Packages() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const list = useAsync(() => api(`/az/admin/packages?q=${encodeURIComponent(q)}&status=${status}`), [q, status]);
  const [act, setAct] = useState(null);
  const toast = useToast();
  const toggle = async (p, paid, extra = {}) => {
    try { await api(`/az/admin/packages/${p.id}/activate`, { method: 'POST', body: { paid, ...extra } }); toast(paid ? 'تم التفعيل ✅' : 'تم إلغاء التفعيل'); setAct(null); list.reload(); } catch (e) { toast(e.message, 'err'); }
  };
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="flex-1 font-display text-3xl font-bold">الدعوات</h1>
        <div className="relative"><Search size={16} className="absolute right-3 top-3 text-slate-500" /><input className="input !py-2.5 pr-9" placeholder="بحث بالاسم أو الرقم" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="flex rounded-2xl bg-white/5 p-1 text-sm">{[['', 'الكل'], ['paid', 'مدفوعة'], ['unpaid', 'غير مدفوعة']].map(([k, t]) => <button key={k} onClick={() => setStatus(k)} className={`rounded-xl px-3 py-1.5 ${status === k ? 'bg-white text-ink-950' : 'text-slate-300'}`}>{t}</button>)}</div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.loading && !list.data && [...Array(6)].map((_, i) => <Skeleton key={i} className="h-40" />)}
        {list.data?.map((p, i) => (
          <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3) }} className="flex gap-3 rounded-3xl border border-white/[0.08] bg-white/[0.035] p-3">
            <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-xl" style={{ background: designById(p.design).palette.bg[1] }}>
              <div className="absolute right-1 top-1 w-[200px] origin-top-right scale-[0.44]">
                <InvitationCard inv={{ kind: 'wedding', lang: 'ar', design: p.design || 'p0-s0-o0', audience: 'all', header: 'bism', fields: { groom: p.title } }} mode="mini" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="truncate font-display font-bold">{p.title}</p>
                {p.paid ? <span className="chip shrink-0 bg-volt-400/15 text-volt-200"><Crown size={11} /> مدفوعة</span> : <span className="chip shrink-0 bg-white/5 text-slate-400">مجانية</span>}
              </div>
              <p className="text-xs text-slate-400">{p.owner} · <span dir="ltr">{'0' + String(p.owner_phone).replace(/^964/, '')}</span></p>
              <p className="mt-1 text-xs text-slate-500">{TYPE[p.type]} · {p.events} رابط · {p.guests} ضيف مؤكد · {iqd(p.price)}</p>
              <div className="mt-3 flex gap-2">
                {p.slug && <a href={`/inv/${p.slug}?preview=1`} target="_blank" rel="noreferrer" className="btn-ghost !rounded-xl !px-3 !py-1.5 text-xs"><ExternalLink size={13} /> فتح</a>}
                {p.paid ? <button onClick={() => toggle(p, false)} className="btn-ghost !rounded-xl !px-3 !py-1.5 text-xs text-rose-300"><XCircle size={13} /> إلغاء التفعيل</button>
                  : <button onClick={() => setAct(p)} className="btn-volt !rounded-xl !px-3 !py-1.5 text-xs"><CheckCircle2 size={13} /> تفعيل يدوي</button>}
              </div>
            </div>
          </motion.div>
        ))}
        {list.data?.length === 0 && <p className="text-slate-500">ماكو نتائج.</p>}
      </div>
      <ActivateSheet pkg={act} onClose={() => setAct(null)} onConfirm={(extra) => toggle(act, true, extra)} />
    </div>
  );
}

function ActivateSheet({ pkg, onClose, onConfirm }) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  return (
    <Sheet open={!!pkg} onClose={onClose} title={pkg ? `تفعيل «${pkg.title}»` : ''}>
      {pkg && <div className="space-y-3">
        <p className="rounded-2xl bg-white/5 p-3 text-sm text-slate-300">للزبائن اللي دفعوا نقداً لمندوب أو بحوالة. ينسجل كدفعة «يدوي» بالإيراد.</p>
        <Field label="المبلغ المستلم (د.ع)" hint={`السعر الحالي: ${iqd(pkg.price)} — اكتب 0 للتفعيل المجاني (هدية)`}><input className="input tabular-nums" inputMode="numeric" placeholder={String(pkg.price)} value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} /></Field>
        <Field label="ملاحظة"><input className="input" placeholder="مثلاً: نقدي — مندوب الكرادة" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <button onClick={() => onConfirm({ amount: amount === '' ? undefined : Number(amount), note })} className="btn-volt w-full"><CheckCircle2 size={18} /> تفعيل</button>
      </div>}
    </Sheet>
  );
}

function UsersTab() {
  const [q, setQ] = useState('');
  const list = useAsync(() => api(`/az/admin/users?q=${encodeURIComponent(q)}`), [q]);
  const toast = useToast();
  const me = session.get()?.user;
  const role = async (u) => {
    if (!confirm(u.role === 'admin' ? `سحب صلاحية الإدارة من ${u.name}؟` : `إعطاء ${u.name} صلاحية الإدارة؟`)) return;
    try { await api(`/az/admin/users/${u.id}/role`, { method: 'POST', body: { role: u.role === 'admin' ? 'host' : 'admin' } }); list.reload(); } catch (e) { toast(e.message, 'err'); }
  };
  const comp = async (u) => {
    if (!confirm(u.comp ? `إلغاء الفتح الكامل لحساب ${u.name}؟` : `فتح كل الميزات لحساب ${u.name} مجاناً؟ (كل دعواته تتفعّل تلقائياً)`)) return;
    try { await api(`/az/admin/users/${u.id}/comp`, { method: 'POST', body: { comp: !u.comp } }); list.reload(); toast(u.comp ? 'رجع حساب عادي' : 'انفتح الحساب بالكامل ✦'); } catch (e) { toast(e.message, 'err'); }
  };
  const total = useMemo(() => (list.data || []).reduce((s, u) => s + Number(u.spent || 0), 0), [list.data]);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex-1"><h1 className="font-display text-3xl font-bold">المستخدمين</h1><p className="text-sm text-slate-400">{list.data?.length || 0} مستخدم · مجموع الصرف {iqd(total)}</p></div>
        <div className="relative"><Search size={16} className="absolute right-3 top-3 text-slate-500" /><input className="input !py-2.5 pr-9" placeholder="بحث بالاسم أو الرقم" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div className="overflow-x-auto rounded-3xl border border-white/[0.08] bg-white/[0.035]">
        <table className="w-full min-w-[640px] text-sm">
          <thead><tr className="text-right text-xs text-slate-500"><th className="p-4">المستخدم</th><th>الهاتف / الإيميل</th><th>دعوات</th><th>مدفوعة</th><th>صرف</th><th>انضم</th><th></th></tr></thead>
          <tbody>
            {list.data?.map((u) => (
              <tr key={u.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                <td className="p-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-volt-400/15 font-bold text-volt-200">{u.name.trim()[0]}</div><span className="font-semibold">{u.name}</span>{u.role === 'admin' && <span className="chip bg-volt-400/15 text-volt-200"><ShieldCheck size={11} /> مدير</span>}{!!u.comp && <span className="chip bg-mint-400/15 text-mint-300">✦ مفتوح بالكامل</span>}</div></td>
                <td dir="ltr" className="text-right tabular-nums text-slate-300">{u.phone ? '0' + String(u.phone).replace(/^964/, '') : u.email}</td>
                <td className="tabular-nums">{u.packages}</td><td className="tabular-nums">{u.paid}</td>
                <td className="font-semibold tabular-nums text-volt-200">{Number(u.spent) ? iqd(u.spent) : '—'}</td>
                <td className="text-xs text-slate-500">{timeAgo(String(u.created_at))}</td>
                <td className="space-x-3 space-x-reverse whitespace-nowrap pl-4">
                  <button onClick={() => comp(u)} className={`text-xs ${u.comp ? 'text-mint-300' : 'text-slate-500'} hover:text-mint-200`}>{u.comp ? 'إلغاء الفتح' : 'فتح كل الميزات'}</button>
                  {u.id !== me?.id && <button onClick={() => role(u)} className="text-xs text-slate-500 hover:text-volt-200">{u.role === 'admin' ? 'سحب الإدارة' : 'جعله مدير'}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SettingsTab() {
  const ov = useAsync(() => api('/az/admin/overview?days=7'), []);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const s = ov.data?.settings;
  const v = f || (s && { single: s.prices.single.price, bundle: s.prices.bundle.price, was: s.prices.bundle.was || '', business: s.prices.business.price, freeRsvpLimit: s.freeRsvpLimit, freeGuests: s.freeGuests, maxGuests: s.maxGuests, luxExtra: s.luxExtra ?? 10000 });
  const set = (k) => (e) => setF({ ...v, [k]: e.target.value.replace(/\D/g, '') });
  const save = async () => {
    setBusy(true);
    try {
      await api('/az/admin/settings', { method: 'PUT', body: { prices: { single: { price: +v.single }, bundle: { price: +v.bundle, was: +v.was || undefined }, business: { price: +v.business } }, freeRsvpLimit: +v.freeRsvpLimit, freeGuests: +v.freeGuests, maxGuests: +v.maxGuests, luxExtra: +v.luxExtra } });
      toast('انحفظت الإعدادات — تطبّقت فوراً على التطبيق والموقع'); setF(null); ov.reload();
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  if (!v) return <Skeleton className="h-80" />;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="الأسعار (د.ع)" sub="تتطبق فوراً على كل الزبائن الجدد">
        <div className="space-y-3">
          <Field label="مناسبة وحدة"><input className="input tabular-nums" inputMode="numeric" value={v.single} onChange={set('single')} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="باقة العرس"><input className="input tabular-nums" inputMode="numeric" value={v.bundle} onChange={set('bundle')} /></Field>
            <Field label="السعر قبل الخصم (يظهر مشطوب)"><input className="input tabular-nums" inputMode="numeric" value={v.was} onChange={set('was')} /></Field>
          </div>
          <Field label="افتتاح / شركات"><input className="input tabular-nums" inputMode="numeric" value={v.business} onChange={set('business')} /></Field>
          <Field label="إضافة التصاميم الفاخرة ✦ (0 = بدون إضافة)"><input className="input tabular-nums" inputMode="numeric" value={v.luxExtra} onChange={set('luxExtra')} /></Field>
        </div>
      </Panel>
      <Panel title="حدود النسخة المجانية" sub="كلما قلّت، زاد الدافع للترقية">
        <div className="space-y-3">
          <Field label="حد تأكيدات الحضور المجانية"><input className="input tabular-nums" inputMode="numeric" value={v.freeRsvpLimit} onChange={set('freeRsvpLimit')} /></Field>
          <Field label="حد قائمة المدعوين المجانية"><input className="input tabular-nums" inputMode="numeric" value={v.freeGuests} onChange={set('freeGuests')} /></Field>
          <Field label="أقصى عدد مدعوين للدعوة المدفوعة"><input className="input tabular-nums" inputMode="numeric" value={v.maxGuests} onChange={set('maxGuests')} /></Field>
        </div>
      </Panel>
      <div className="lg:col-span-2"><button onClick={save} disabled={busy || !f} className="btn-volt w-full sm:w-auto">{busy ? <Spinner /> : <><Save size={18} /> حفظ الإعدادات</>}</button></div>
      <Panel title="ملاحظة" className="lg:col-span-2"><p className="text-sm leading-7 text-slate-400"><Sparkles size={14} className="inline text-volt-300" /> صلاحية المدير تنعطى لرقم الهاتف المكتوب بمتغير <code className="text-volt-200">AZIMA_ADMIN_PHONE</code> بالخادم وقت التسجيل، أو من تبويب «المستخدمين» بزر «جعله مدير».</p></Panel>
    </div>
  );
}
