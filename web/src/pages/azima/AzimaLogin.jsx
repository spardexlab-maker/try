import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../AuthShell';
import { api, session } from '../../lib/api';
import { Field, Spinner, useToast } from '../../ui';

export default function AzimaLogin() {
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const toast = useToast();
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const r = await api('/az/auth/login', { method: 'POST', body: f }); session.set(r); nav(r.user.role === 'az_admin' ? '/azima/admin' : '/azima/app'); }
    catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="دخول عزيمة" sub="شوف منو أكد حضوره">
      <form onSubmit={submit} className="space-y-4">
        <Field label="رقم الهاتف أو الإيميل"><input className="input num" dir="ltr" inputMode="email" autoCapitalize="none" required placeholder="07XX XXX XXXX  أو  name@mail.com" value={f.phone || ''} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="كلمة المرور"><input className="input" type="password" required value={f.password || ''} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <button className="btn-volt w-full" disabled={busy}>{busy ? <Spinner /> : 'دخول'}</button>
        <p className="text-center text-sm text-slate-400">ما عندك حساب؟ <Link to="/azima/register" className="text-volt-300">سوّي حساب</Link></p>
      </form>
    </AuthShell>
  );
}
