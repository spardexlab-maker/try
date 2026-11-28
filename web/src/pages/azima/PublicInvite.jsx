import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAsync, Spinner } from '../../ui';
import InvitationCard from '../../azima/InvitationCard';
import { UI } from '../../azima/texts';

// صفحة الدعوة اللي يفتحها الضيف من الواتساب
export default function PublicInvite() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const preview = params.get('preview');
  const g = params.get('g');
  const qs = new URLSearchParams({ ...(preview ? { preview: 1 } : {}), ...(g ? { g } : {}) }).toString();
  const { data, error } = useAsync(() => api(`/az/i/${slug}${qs ? '?' + qs : ''}`), [slug]);
  if (error) return <div className="grid min-h-screen place-items-center bg-[#0b0b0f] p-6 text-center text-[#f6eedc]"><p className="text-xl" style={{ fontFamily: '"Amiri", serif' }}>{error.message}</p></div>;
  if (!data) return <div className="grid min-h-screen place-items-center bg-[#0b0b0f] text-[#d4af37]"><Spinner className="!h-8 !w-8" /></div>;
  if (data.locked && !preview) return (
    <div className="grid min-h-screen place-items-center bg-[#0b0b0f] p-6 text-center text-[#f6eedc]">
      <div><p className="text-5xl">💌</p><p className="mt-4 text-xl" style={{ fontFamily: '"Amiri", serif' }}>{UI[data.lang]?.locked}</p></div>
    </div>
  );
  return <InvitationCard inv={data} mode="full" onRsvp={(body) => api(`/az/i/${slug}/rsvp`, { method: 'POST', body: { ...body, g: g || undefined } })} />;
}
