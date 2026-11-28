import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthShell from '../AuthShell';
import { api, session } from '../../lib/api';
import { Field, Spinner, useAsync, useToast } from '../../ui';

export default function DawriRegister() {
  const meta = useAsync(() => api('/q/meta'), []);
  const [f, setF] = useState({ specialty: 'طب عام', governorate: 'بغداد' });
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const toast = useToast();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const r = await api('/auth/register-clinic', { method: 'POST', body: { ...f, name: f.doctorName } }); session.set(r); toast('أهلاً دكتور 👋 عندك 30 يوم مجاناً'); nav('/clinic'); }
    catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="سجّل عيادتك بـ«دوري»" sub="30 يوم مجاناً — بدون أي دفع">
      <form onSubmit={submit} className="space-y-3">
        <Field label="اسم الطبيب"><input className="input" required placeholder="د. ..." value={f.doctorName || ''} onChange={set('doctorName')} /></Field>
        <Field label="اسم العيادة"><input className="input" required value={f.clinicName || ''} onChange={set('clinicName')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="الاختصاص"><select className="input" value={f.specialty} onChange={set('specialty')}>{meta.data?.specialties.map((s) => <option key={s} className="bg-ink-900">{s}</option>)}</select></Field>
          <Field label="المحافظة"><select className="input" value={f.governorate} onChange={set('governorate')}>{meta.data?.governorates.map((s) => <option key={s} className="bg-ink-900">{s}</option>)}</select></Field>
        </div>
        <Field label="المنطقة"><input className="input" value={f.area || ''} onChange={set('area')} /></Field>
        <Field label="رقم الهاتف"><input className="input num" dir="ltr" required inputMode="tel" placeholder="07XX XXX XXXX" value={f.phone || ''} onChange={set('phone')} /></Field>
        <Field label="كلمة المرور"><input className="input" type="password" minLength={6} required value={f.password || ''} onChange={set('password')} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'إنشاء العيادة'}</button>
      </form>
    </AuthShell>
  );
}
