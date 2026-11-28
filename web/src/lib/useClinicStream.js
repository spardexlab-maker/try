import { useEffect, useState } from 'react';

// اشتراك مباشر بحالة طابور العيادة (SSE) مع رجوع تلقائي للاستطلاع إذا انقطع
export function useClinicStream(slug) {
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!slug) return;
    let es, poll, closed = false;
    const fetchOnce = () => fetch(`/api/q/c/${slug}`).then((r) => (r.ok ? r.json() : Promise.reject(r))).then(setState).catch(() => setError('العيادة غير موجودة'));
    const startPoll = () => { if (!poll) poll = setInterval(fetchOnce, 8000); };
    try {
      es = new EventSource(`/api/q/c/${slug}/stream`);
      es.onmessage = (e) => { setState(JSON.parse(e.data)); setLive(true); };
      es.onerror = () => { setLive(false); if (!closed) { fetchOnce(); startPoll(); } };
    } catch { fetchOnce(); startPoll(); }
    return () => { closed = true; es?.close(); clearInterval(poll); };
  }, [slug]);
  return { state, error, live };
}

export const etaText = (mins) => {
  if (mins <= 1) return 'هسه تقريباً';
  if (mins < 60) return `~${Math.round(mins)} دقيقة`;
  const h = Math.floor(mins / 60), m = Math.round(mins % 60);
  return `~${h} ساعة${m ? ` و ${m} دقيقة` : ''}`;
};
