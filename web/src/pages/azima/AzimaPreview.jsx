import { useEffect, useState } from 'react';
import InvitationCard from '../../azima/InvitationCard';

// معاينة تُفتح داخل تطبيق الهاتف (WebView). البيانات تجي بالـ hash أو عبر window.__setInv
const decode = (h) => { try { return JSON.parse(decodeURIComponent(escape(atob(h.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return null; } };

export default function AzimaPreview() {
  const [inv, setInv] = useState(() => decode(location.hash.slice(1)));
  const [k, setK] = useState(0);
  useEffect(() => {
    window.__setInv = (d) => { setInv(d); setK((x) => x + 1); };
    const onHash = () => { const d = decode(location.hash.slice(1)); if (d) { setInv(d); setK((x) => x + 1); } };
    window.addEventListener('hashchange', onHash);
    window.ReactNativeWebView?.postMessage('ready');
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  if (!inv) return <div className="min-h-screen bg-black" />;
  return <InvitationCard key={k} inv={{ slug: 'preview', ...inv }} mode={inv.opener ? 'full' : 'preview'} onRsvp={async () => {}} />;
}
