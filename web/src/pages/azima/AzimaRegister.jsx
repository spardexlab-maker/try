import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../AuthShell';
import { api, session } from '../../lib/api';
import { Field, Spinner, useToast } from '../../ui';

export default function AzimaRegister() {
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const toast = useToast();
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const r = await api('/az/auth/register', { method: 'POST', body: f }); session.set(r); toast('أهلاً بيك بعزيمة 💌'); nav('/azima/new'); }
    catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="سوّي دعوتك" sub="حساب واحد لكل مناسباتك — تشوف منو جاي لحظة بلحظة">
      <form onSubmit={submit} className="space-y-4">
        <Field label="اسمك"><input className="input" required value={f.name || ''} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="رقم الهاتف أو الإيميل"><input className="input num" dir="ltr" inputMode="email" autoCapitalize="none" required placeholder="07XX XXX XXXX  أو  name@mail.com" value={f.phone || ''} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="كلمة المرور"><input className="input" type="password" minLength={6} required value={f.password || ''} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <button className="btn-volt w-full" disabled={busy}>{busy ? <Spinner /> : 'ابدأ'}</button>
        <p className="text-center text-sm text-slate-400">عندك حساب؟ <Link to="/azima/login" className="text-volt-300">دخول</Link></p>
      </form>
    </AuthShell>
  );
}
