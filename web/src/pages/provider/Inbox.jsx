import { useState } from 'react';
import { motion } from 'framer-motion';
import { Megaphone, Send, AlertTriangle, CheckCircle2, Phone } from 'lucide-react';
import { api } from '../../lib/api';
import { timeAgo, localPhone } from '../../lib/format';
import { Field, Spinner, useAsync, useToast } from '../../ui';
import { useProvider, PageHead } from './ProviderApp';

export default function Inbox() {
  const { isOwner } = useProvider();
  const ann = useAsync(() => api('/p/announcements'), []);
  const rep = useAsync(() => api('/p/reports'), []);
  const [f, setF] = useState({ title: '', body: '' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const post = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api('/p/announcements', { method: 'POST', body: f }); toast('وصل الإعلان لكل المشتركين 📣'); setF({ title: '', body: '' }); ann.reload(); }
    catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };
  const close = async (r) => { await api(`/p/reports/${r.id}`, { method: 'PUT', body: { status: r.status === 'open' ? 'done' : 'open' } }); rep.reload(); };

  return (
    <div>
      <PageHead title="الإعلانات والبلاغات" sub="جدول التشغيل، الصيانة، بلاغات الانقطاع" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          {isOwner && (
            <form onSubmit={post} className="card mb-4 space-y-3">
              <p className="flex items-center gap-2 font-display font-bold"><Megaphone size={18} className="text-volt-300" /> إعلان جديد</p>
              <Field label="العنوان"><input className="input" required placeholder="جدول التشغيل لهذا الأسبوع" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
              <Field label="التفاصيل"><textarea className="input h-24" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
              <button className="btn-volt w-full" disabled={busy}>{busy ? <Spinner /> : <><Send size={16} /> نشر</>}</button>
            </form>
          )}
          <div className="space-y-3">
            {(ann.data || []).map((a, i) => (
              <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="card !p-4">
                <div className="flex justify-between gap-2"><p className="font-semibold">{a.title}</p><span className="shrink-0 text-xs text-slate-500">{timeAgo(a.created_at)}</span></div>
                {a.body && <p className="mt-1 text-sm leading-7 text-slate-400">{a.body}</p>}
              </motion.div>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-3 flex items-center gap-2 font-display font-bold"><AlertTriangle size={18} className="text-rose-300" /> بلاغات المشتركين</p>
          <div className="space-y-3">
            {(rep.data || []).length === 0 && <p className="card text-sm text-slate-400">ماكو بلاغات 👌</p>}
            {(rep.data || []).map((r) => (
              <motion.div layout key={r.id} className={`card !p-4 ${r.status === 'open' ? 'border-rose-400/30' : 'opacity-60'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div><p className="font-semibold">{r.kind} — {r.name}</p><p className="text-xs text-slate-500">{r.address} · {timeAgo(r.created_at)}</p></div>
                  <button onClick={() => close(r)} className={`chip ${r.status === 'open' ? 'bg-rose-400/15 text-rose-300' : 'bg-mint-400/15 text-mint-300'}`}>
                    {r.status === 'open' ? 'مفتوح' : <><CheckCircle2 size={12} /> تم</>}
                  </button>
                </div>
                {r.note && <p className="mt-2 text-sm text-slate-300">{r.note}</p>}
                {r.phone && <a href={`tel:${localPhone(r.phone)}`} className="mt-2 inline-flex items-center gap-1 text-xs text-mint-300"><Phone size={12} /> اتصال</a>}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
