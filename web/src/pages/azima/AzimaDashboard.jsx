import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Users, Eye, Copy, MessageCircle, Pencil, ExternalLink, LogOut, Crown, Trash2, UserCheck, UserX, Printer, CopyPlus } from 'lucide-react';
import { api, session } from '../../lib/api';
import { iqd, timeAgo } from '../../lib/format';
import { Logo, Aurora, Sheet, Empty, Skeleton, AnimatedNumber, useAsync, useToast, ease, Spinner } from '../../ui';
import { PayFlow } from '../../ui/PayFlow';
import InvitationCard from '../../azima/InvitationCard';
import { KINDS } from '../../azima/texts';

const AUD = { all: '', men: 'الرجال', women: 'النساء' };

export default function AzimaDashboard() {
  const pk = useAsync(() => api('/az/packages'), []);
  const gw = useAsync(() => api('/meta'), []);
  const [guests, setGuests] = useState(null);
  const [invites, setInvites] = useState(null);
  const [pay, setPay] = useState(null);
  const nav = useNavigate();
  const toast = useToast();
  const user = session.get()?.user;
  const link = (e) => `${location.origin}/inv/${e.slug}`;
  const copy = (e) => { navigator.clipboard?.writeText(link(e)); toast('تم نسخ الرابط 📋'); };
  const wa = (e) => window.open(`https://wa.me/?text=${encodeURIComponent(`${KINDS[e.kind].icon} دعوة ${KINDS[e.kind].ar}${e.audience !== 'all' ? ` (${AUD[e.audience]})` : ''}\n${link(e)}`)}`, '_blank');
  const dup = async (e) => { const aud = e.audience === 'men' ? 'women' : e.audience === 'women' ? 'men' : 'women'; await api(`/az/events/${e.id}/duplicate`, { method: 'POST', body: { audience: aud } }); toast(`انضافت دعوة ${AUD[aud]}`); pk.reload(); };
  const delPkg = async (p) => { if (!confirm(`حذف «${p.title}» وكل دعواتها؟`)) return; await api(`/az/packages/${p.id}`, { method: 'DELETE' }); pk.reload(); };
  const totals = (pk.data || []).flatMap((p) => p.events).reduce((t, e) => ({ guests: t.guests + e.guests, views: t.views + e.views, responses: t.responses + e.responses }), { guests: 0, views: 0, responses: 0 });

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 pb-16">
      <Aurora />
      <header className="flex items-center justify-between py-4">
        <div className="flex items-center gap-2"><Logo withText={false} /><span className="font-display text-xl font-bold">عزيمة</span></div>
        <div className="flex items-center gap-2">
          <Link to="/azima/new" className="btn-volt !py-2 text-sm"><Plus size={16} /> دعوة جديدة</Link>
          <button onClick={() => { session.clear(); nav('/azima/login'); }} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/5" aria-label="خروج"><LogOut size={16} /></button>
        </div>
      </header>
      <h1 className="mt-2 font-display text-3xl font-bold">هلا {user?.name} 💌</h1>

      {pk.data?.length > 0 && (
        <div className="mt-5 grid grid-cols-3 gap-3">
          {[['ضيوف مؤكدين', totals.guests, UserCheck, 'text-mint-300'], ['ردود', totals.responses, Users, 'text-sky-300'], ['مشاهدات', totals.views, Eye, 'text-volt-300']].map(([t, v, I, c]) => (
            <div key={t} className="card !p-4"><I size={18} className={c} /><p className="mt-2 font-display text-2xl font-bold sm:text-3xl"><AnimatedNumber value={v} /></p><p className="text-xs text-slate-400">{t}</p></div>
          ))}
        </div>
      )}

      <div className="mt-6 space-y-6">
        {pk.loading && !pk.data && <Skeleton className="h-64" />}
        {pk.data?.length === 0 && <Empty icon={Plus} title="ما عندك دعوات بعد" text="سوّي أول دعوة بخمس دقايق — اختار من 248 تصميم." action={<Link to="/azima/new" className="btn-volt">سوّي دعوتك</Link>} />}
        {pk.data?.map((p, pi) => {
          const needs = p.events.some((e) => e.needsPayment);
          return (
            <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: pi * 0.06, ease }} className="card !p-4 sm:!p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-xl font-bold">{p.title}</p>
                  <p className="text-xs text-slate-400">{{ single: 'مناسبة', bundle: 'باقة العرس', business: 'افتتاح' }[p.type]} · {p.paid ? <span className="text-volt-300"><Crown size={11} className="inline" /> مميزة</span> : 'مجانية'}</p>
                </div>
                <div className="flex gap-2">
                  {!p.paid && <button onClick={() => setPay(p)} className={`${needs ? 'btn-volt' : 'btn-ghost'} !py-2 text-sm`}><Crown size={15} /> {needs ? `فعّل الدعوة — ${iqd(p.price)}` : `ترقية — ${iqd(p.price)}`}</button>}
                  <button onClick={() => delPkg(p)} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/5 text-slate-400 hover:text-rose-300" aria-label="حذف"><Trash2 size={16} /></button>
                </div>
              </div>
              {needs && <p className="mb-4 rounded-2xl border border-volt-400/30 bg-volt-400/10 p-3 text-sm text-volt-100">⚠️ الدعوة تستخدم تصميم أو موسيقى أو صورة مميزة — الرابط ما يشتغل للضيوف إلا بعد التفعيل.</p>}
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {p.events.map((e) => (
                  <div key={e.id} className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
                    <div className="relative h-44 overflow-hidden">
                      <div className="pointer-events-none absolute inset-x-6 top-3 origin-top scale-[0.62]"><InvitationCard inv={e} mode="mini" /></div>
                      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/30 to-transparent" />
                      <div className="absolute bottom-3 right-4 flex items-center gap-2">
                        <span className="chip bg-white/15 text-white">{KINDS[e.kind].icon} {KINDS[e.kind].ar}</span>
                        {e.audience !== 'all' && <span className="chip bg-volt-400/20 text-volt-200">{AUD[e.audience]}</span>}
                      </div>
                    </div>
                    <div className="p-4">
                      <button onClick={() => setGuests(e)} className="flex w-full items-center justify-between rounded-2xl bg-mint-400/10 p-3 text-right hover:bg-mint-400/15">
                        <span><span className="text-xs text-slate-400">جايين</span><br /><span className="font-display text-3xl font-bold text-mint-300 num"><AnimatedNumber value={e.guests} /></span> <span className="text-sm text-slate-400">ضيف</span></span>
                        <span className="text-left text-xs text-slate-400">{e.responses} رد<br />{e.declined} اعتذار<br />{e.views} مشاهدة</span>
                      </button>
                      <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                        <p className="text-xs font-semibold text-slate-200">🔗 الرابط العام — دزه لأي أحد</p>
                        <p className="mt-0.5 text-[11px] leading-5 text-slate-400">اللي يفتحه يكتب اسمه وعدد الحضور ويأكد — وإنت يزيد عندك العداد</p>
                        <button onClick={() => copy(e)} dir="ltr" className="mt-2 w-full truncate rounded-xl bg-black/30 px-3 py-2 text-left font-mono text-[11px] text-volt-100 hover:bg-black/40" title="نسخ">{location.host}/inv/{e.slug}</button>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <button onClick={() => copy(e)} className="btn-volt !rounded-xl !py-2 text-xs"><Copy size={15} /> نسخ الرابط</button>
                          <button onClick={() => wa(e)} className="btn !rounded-xl bg-[#25D366]/15 !py-2 text-xs text-[#5ee08f]"><MessageCircle size={15} /> واتساب</button>
                        </div>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <a href={`/inv/${e.slug}?preview=1`} target="_blank" rel="noreferrer" className="btn-ghost !rounded-xl !py-2 text-xs"><ExternalLink size={15} /> شوف الدعوة</a>
                        <Link to={`/azima/edit/${e.id}`} className="btn-ghost !rounded-xl !py-2 text-xs"><Pencil size={15} /> تعديل</Link>
                      </div>
                      <button onClick={() => setInvites(e)} className="mt-2 flex w-full items-center justify-between rounded-xl border border-volt-400/25 bg-volt-400/5 px-3 py-2 text-xs text-volt-100 hover:bg-volt-400/10">
                        <span className="flex items-center gap-1.5"><Users size={14} /> قائمة المدعوين (اختياري)</span>
                        <span className="text-slate-400">{e.invited ? `${e.invited} مدعو · ${e.opened} فتحوا` : 'رابط شخصي لكل ضيف'}</span>
                      </button>
                      <button onClick={() => dup(e)} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs text-slate-400 hover:bg-white/5"><CopyPlus size={14} /> {e.audience === 'all' ? 'سوّي نسخة للنساء' : `سوّي نسخة ${e.audience === 'men' ? 'للنساء' : 'للرجال'}`}</button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>

      <GuestsSheet ev={guests} onClose={() => setGuests(null)} />
      <InviteListSheet ev={invites} onClose={() => { setInvites(null); pk.reload(); }} />
      <Sheet open={!!pay} onClose={() => setPay(null)} title={pay ? `تفعيل «${pay.title}» — ${iqd(pay.price)}${pay.lux ? ' (يشمل التصميم الفاخر)' : ''}` : ''}>
        {pay && <PayFlow gateways={gw.data?.gateways || []} feeNote={false} start={(method) => api(`/az/packages/${pay.id}/checkout`, { method: 'POST', body: { method } })} />}
      </Sheet>
    </div>
  );
}

function GuestsSheet({ ev, onClose }) {
  const list = useAsync(() => (ev ? api(`/az/events/${ev.id}/rsvps`) : Promise.resolve([])), [ev?.id]);
  const rows = list.data || [];
  const yes = rows.filter((r) => r.attending);
  const total = yes.reduce((s, r) => s + r.count, 0);
  const csv = () => {
    const text = ['الاسم,العدد,الحالة,الرسالة', ...rows.map((r) => `${r.name},${r.count},${r.attending ? 'جاي' : 'معتذر'},${(r.message || '').replace(/,/g, '،')}`)].join('\n');
    const a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,﻿' + encodeURIComponent(text); a.download = 'guests.csv'; a.click();
  };
  return (
    <Sheet open={!!ev} onClose={onClose} title={ev ? `ضيوف ${KINDS[ev.kind].ar}${ev.audience !== 'all' ? ' · ' + AUD[ev.audience] : ''}` : ''} wide>
      <div className="mb-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-mint-400/10 p-3"><p className="font-display text-3xl font-bold text-mint-300 num">{total}</p><p className="text-xs text-slate-400">شخص جاي</p></div>
        <div className="rounded-2xl bg-white/5 p-3"><p className="font-display text-3xl font-bold num">{yes.length}</p><p className="text-xs text-slate-400">عائلة/رد</p></div>
        <div className="rounded-2xl bg-rose-400/10 p-3"><p className="font-display text-3xl font-bold text-rose-300 num">{rows.length - yes.length}</p><p className="text-xs text-slate-400">معتذر</p></div>
      </div>
      {rows.length > 0 && <div className="mb-3 flex gap-2"><button onClick={csv} className="btn-ghost !py-2 text-sm">⬇️ تنزيل القائمة (Excel)</button><button onClick={() => window.print()} className="btn-ghost !py-2 text-sm"><Printer size={15} /> طباعة</button></div>}
      <div className="space-y-2">
        {rows.length === 0 && <p className="py-8 text-center text-slate-400">لسه ماكو ردود — دز الرابط بالواتساب 💌</p>}
        {rows.map((r) => (
          <div key={r.id} className="rounded-2xl bg-white/[0.04] p-3">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 font-semibold">{r.attending ? <UserCheck size={16} className="text-mint-300" /> : <UserX size={16} className="text-rose-300" />} {r.name}</p>
              <span className="text-sm">{r.attending ? <b className="num text-mint-300">{r.count}</b> : <span className="text-rose-300">معتذر</span>} <span className="text-xs text-slate-500">· {timeAgo(r.created_at)}</span></span>
            </div>
            {r.message && <p className="mt-1 text-sm text-slate-300">💬 {r.message}</p>}
          </div>
        ))}
      </div>
    </Sheet>
  );
}

const ST = {
  sent: ['ما فتح', 'bg-white/5 text-slate-400'], opened: ['فتح الدعوة', 'bg-sky-400/15 text-sky-300'],
  yes: ['أكّد', 'bg-mint-400/15 text-mint-300'], no: ['اعتذر', 'bg-rose-400/15 text-rose-300'],
};
// قائمة المدعوين: رابط شخصي لكل ضيف + حالته
function InviteListSheet({ ev, onClose }) {
  const list = useAsync(() => (ev ? api(`/az/events/${ev.id}/guests`) : Promise.resolve([])), [ev?.id]);
  const [bulk, setBulk] = useState('');
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const rows = list.data || [];
  const parsed = bulk.split('\n').map((l) => l.split(/[,،\t]/).map((x) => x.trim())).filter((r) => r[0]).map(([name, phone, seats]) => ({ name, phone: /\d{10}/.test(phone || '') ? phone : '', seats: Number(seats) || 1 }));
  const add = async () => {
    setBusy(true);
    try { const r = await api(`/az/events/${ev.id}/guests`, { method: 'POST', body: { guests: parsed } }); toast(`انضاف ${r.added} مدعو`); setBulk(''); list.reload(); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  const link = (g) => `${location.origin}/inv/${ev.slug}?g=${g.token}`;
  const msg = (g) => `أهلاً ${g.name} 🤍\nيشرفنا حضورك ${KINDS[ev.kind].ar}${g.seats > 1 ? ` (الدعوة لـ ${g.seats} أشخاص)` : ''}\nافتح دعوتك الخاصة وأكّد حضورك 👇\n${link(g)}`;
  const del = async (g) => { await api(`/az/guests/${g.id}`, { method: 'DELETE' }); list.reload(); };
  const shown = rows.filter((g) => filter === 'all' || g.status === filter);
  const c = (k) => rows.filter((g) => g.status === k).length;
  return (
    <Sheet open={!!ev} onClose={onClose} title={ev ? `قائمة مدعوين ${KINDS[ev.kind].ar}${ev.audience !== 'all' ? ' · ' + AUD[ev.audience] : ''}` : ''} wide>
      <div className="mb-4 grid grid-cols-4 gap-2 text-center">
        {[['مدعو', rows.length, ''], ['فتحوا', rows.length - c('sent'), 'text-sky-300'], ['أكدوا', c('yes'), 'text-mint-300'], ['شخص جاي', rows.filter((g) => g.status === 'yes').reduce((s2, g) => s2 + (g.count || 0), 0), 'text-volt-200']].map(([t, v, cl]) => (
          <div key={t} className="rounded-2xl bg-white/5 p-3"><p className={`font-display text-2xl font-bold tabular-nums ${cl}`}>{v}</p><p className="text-xs text-slate-400">{t}</p></div>
        ))}
      </div>
      <details className="mb-4 rounded-2xl border border-white/10 p-3" open={!rows.length}>
        <summary className="cursor-pointer text-sm font-semibold text-volt-200">➕ إضافة مدعوين (الصق قائمة)</summary>
        <textarea className="input mt-3 h-32 text-sm" placeholder={'كل سطر: الاسم، الهاتف، عدد الأشخاص\nأبو حيدر، 07701234567، 4\nعائلة الجبوري، 07801234567، 6'} value={bulk} onChange={(e) => setBulk(e.target.value)} />
        <button onClick={add} disabled={!parsed.length || busy} className="btn-volt mt-2 w-full !py-2.5 text-sm">{busy ? <Spinner /> : `إضافة ${parsed.length || ''}`}</button>
      </details>
      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto text-sm">
        {[['all', 'الكل'], ['sent', 'ما فتحوا'], ['opened', 'فتحوا وما ردوا'], ['yes', 'أكدوا'], ['no', 'اعتذروا']].map(([k, t]) => <button key={k} onClick={() => setFilter(k)} className={`shrink-0 rounded-full px-3 py-1.5 ${filter === k ? 'bg-volt-400 text-ink-950' : 'bg-white/5 text-slate-300'}`}>{t}</button>)}
      </div>
      <div className="space-y-2">
        {list.loading && !list.data && <Spinner className="mx-auto" />}
        {shown.map((g) => (
          <div key={g.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/5 font-bold">{g.name.trim()[0]}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{g.name} {g.seats > 1 && <span className="text-xs text-slate-500">· {g.seats} أشخاص</span>}</p>
              <span className={`chip mt-0.5 ${ST[g.status][1]}`}>{ST[g.status][0]}{g.status === 'yes' ? ` · ${g.count}` : ''}</span>
              {g.message && <p className="mt-1 truncate text-xs text-slate-400">💬 {g.message}</p>}
            </div>
            <a href={g.phone ? `https://wa.me/964${String(g.phone).replace(/^0/, "")}?text=${encodeURIComponent(msg(g))}` : `https://wa.me/?text=${encodeURIComponent(msg(g))}`} target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-full bg-[#25D366]/15 text-[#5ee08f]" aria-label="واتساب"><MessageCircle size={16} /></a>
            <button onClick={() => { navigator.clipboard?.writeText(link(g)); toast('انسخ الرابط الشخصي'); }} className="grid h-9 w-9 place-items-center rounded-full bg-white/5" aria-label="نسخ"><Copy size={15} /></button>
            <button onClick={() => del(g)} className="text-slate-500 hover:text-rose-300" aria-label="حذف"><Trash2 size={15} /></button>
          </div>
        ))}
        {list.data && !shown.length && <p className="py-6 text-center text-slate-500">{rows.length ? 'ماكو أحد بهذا الفلتر' : 'ضيف أسماء المدعوين — كل واحد ياخذ رابط يرحب باسمه'}</p>}
      </div>
    </Sheet>
  );
}
