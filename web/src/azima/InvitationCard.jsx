import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import { MapPin, CalendarPlus, Share2, Printer, Volume2, VolumeX, Minus, Plus, Check } from 'lucide-react';
import { designById, fontFor } from './designs';
import { KINDS, UI, headerText, invitationText, headline, dateParts, timeLabel } from './texts';
import { Ornament, Divider } from './Ornaments';
import LuxArt from './LuxArt';
import { foilCss } from './lux';
import { playMusic } from './music';
import { nameFont } from './fonts';

const ease = [0.22, 1, 0.36, 1];

// غبار ذهبي متحرك بالخلفية
function Particles({ color, n = 26 }) {
  const dots = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: (i * 37) % 100, d: 6 + ((i * 13) % 9), s: 2 + (i % 4), delay: (i % 7) * 0.8 })), [n]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {dots.map((p, i) => (
        <motion.span key={i} className="absolute rounded-full" style={{ left: `${p.x}%`, bottom: -10, width: p.s, height: p.s, background: color, boxShadow: `0 0 8px ${color}` }}
          animate={{ y: [0, -900], opacity: [0, 1, 0] }} transition={{ duration: p.d, repeat: Infinity, delay: p.delay, ease: 'linear' }} />
      ))}
    </div>
  );
}

// شاشة الفتح: ظرف أو بوابة
function Opener({ design, onOpen, label, initials }) {
  const { palette: p, opening } = design;
  const [opening_, setOpening] = useState(false);
  const go = () => { if (opening_) return; setOpening(true); setTimeout(onOpen, 1300); };
  const seal = (
    <motion.button onClick={go} whileHover={{ scale: 1.06 }} animate={opening_ ? { scale: [1, 1.3, 0], opacity: [1, 1, 0] } : { scale: [1, 1.05, 1] }}
      transition={opening_ ? { duration: 0.6 } : { duration: 2, repeat: Infinity }}
      className="relative z-20 grid h-24 w-24 place-items-center rounded-full font-bold shadow-2xl"
      style={{ background: `radial-gradient(circle at 35% 30%, ${p.accent2}, ${p.accent} 70%)`, color: p.dark ? p.card : '#fff', fontFamily: '"Aref Ruqaa", serif', fontSize: 26 }}>
      {initials || '❤'}
      <span className="absolute inset-1.5 rounded-full border border-white/40" />
    </motion.button>
  );
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-hidden" style={{ background: `linear-gradient(160deg, ${p.bg[0]}, ${p.bg[1]})`, perspective: 1200 }}
      exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <Particles color={p.accent} n={18} />
      {opening === 0 ? (
        <div className="relative w-[min(86vw,380px)]" style={{ aspectRatio: '1.45' }}>
          <motion.div className="absolute inset-0 rounded-2xl shadow-2xl" style={{ background: p.card, border: `1px solid ${p.accent}55` }}
            animate={opening_ ? { y: 260, opacity: 0 } : {}} transition={{ delay: 0.7, duration: 0.7, ease }} />
          <motion.div className="absolute inset-x-0 top-0 h-[62%] origin-top" style={{ background: `linear-gradient(180deg, ${p.accent2}, ${p.accent})`, clipPath: 'polygon(0 0, 100% 0, 50% 100%)', transformStyle: 'preserve-3d' }}
            animate={opening_ ? { rotateX: 180, opacity: 0.6 } : {}} transition={{ duration: 0.8, ease }} />
          <div className="absolute inset-x-0 bottom-0 h-[55%] rounded-b-2xl" style={{ background: `linear-gradient(0deg, ${p.card}, ${p.card}ee)`, clipPath: 'polygon(0 40%, 50% 0, 100% 40%, 100% 100%, 0 100%)' }} />
          <div className="absolute inset-0 grid place-items-center">{seal}</div>
        </div>
      ) : (
        <>
          {[0, 1].map((side) => (
            <motion.div key={side} className="absolute top-0 h-full w-1/2" style={{ [side ? 'right' : 'left']: 0, transformOrigin: side ? 'right center' : 'left center', background: `linear-gradient(${side ? 270 : 90}deg, ${p.bg[1]}, ${p.card})`, borderInline: `2px solid ${p.accent}66` }}
              animate={opening_ ? { rotateY: side ? 110 : -110, opacity: 0.2 } : {}} transition={{ duration: 1.1, ease }}>
              <svg viewBox="0 0 100 300" preserveAspectRatio="none" className="absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)]" fill="none" stroke={p.accent} strokeWidth="0.8">
                <path d={side ? 'M5 300 V80 Q5 20 95 8' : 'M95 300 V80 Q95 20 5 8'} vectorEffect="non-scaling-stroke" />
                <path d={side ? 'M15 300 V90 Q15 35 95 22' : 'M85 300 V90 Q85 35 5 22'} vectorEffect="non-scaling-stroke" opacity="0.5" />
              </svg>
            </motion.div>
          ))}
          <div className="relative z-10">{seal}</div>
        </>
      )}
      <motion.p className="absolute bottom-[14%] text-lg" style={{ color: p.text, fontFamily: '"El Messiri", serif' }} animate={{ opacity: opening_ ? 0 : [0.5, 1, 0.5] }} transition={{ duration: 2, repeat: opening_ ? 0 : Infinity }}>
        {label}
      </motion.p>
    </motion.div>
  );
}

function Countdown({ date, time, t, p }) {
  const target = useMemo(() => (date ? new Date(`${date}T${time || '18:00'}:00`) : null), [date, time]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  if (!target || isNaN(target)) return null;
  const diff = target - now;
  if (diff < -6 * 3600e3) return <p className="text-sm" style={{ color: p.muted }}>{t.past}</p>;
  if (diff <= 0) return <p className="font-bold" style={{ color: p.accent }}>{t.soon}</p>;
  const parts = [[Math.floor(diff / 864e5), t.days], [Math.floor((diff / 36e5) % 24), t.hours], [Math.floor((diff / 6e4) % 60), t.minutes], [Math.floor((diff / 1e3) % 60), t.seconds]];
  return (
    <div className="flex justify-center gap-2" dir="ltr">
      {parts.map(([v, l]) => (
        <div key={l} className="w-16 rounded-xl py-2 text-center" style={{ background: p.accent + '18', border: `1px solid ${p.accent}44` }}>
          <AnimatePresence mode="popLayout"><motion.p key={v} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }} className="text-2xl font-bold tabular-nums" style={{ color: p.accent }}>{v}</motion.p></AnimatePresence>
          <p className="text-[10px]" style={{ color: p.muted }}>{l}</p>
        </div>
      ))}
    </div>
  );
}

function Rsvp({ inv, t, p, onSubmit }) {
  const key = `az-rsvp-${inv.slug}`;
  const [saved, setSaved] = useState(() => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } });
  const [f, setF] = useState(saved || { name: inv.guest?.name || '', count: inv.guest?.seats || 1, attending: true, message: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const device = useMemo(() => { try { let d = localStorage.getItem('az-device'); if (!d) { d = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('az-device', d); } return d; } catch { return ''; } }, []);
  const send = async (attending) => {
    if (!f.name.trim()) return setErr(t.name + ' ✍️');
    setBusy(true); setErr('');
    try { await onSubmit({ ...f, attending, device }); const v = { ...f, attending }; setSaved(v); try { localStorage.setItem(key, JSON.stringify(v)); } catch {} setDone(true); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const inputStyle = { background: p.dark ? '#ffffff10' : '#00000008', border: `1px solid ${p.accent}44`, color: p.text };
  if (done) return (
    <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="py-4 text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} className="mx-auto grid h-16 w-16 place-items-center rounded-full" style={{ background: p.accent, color: p.card }}><Check size={32} /></motion.div>
      <p className="mt-3 text-lg font-bold">{t.thanks}</p>
      <button onClick={() => setDone(false)} className="mt-2 text-sm underline" style={{ color: p.muted }}>✎</button>
    </motion.div>
  );
  return (
    <div className="space-y-3 text-start">
      <input className="w-full rounded-xl px-4 py-3 outline-none" style={inputStyle} placeholder={t.name} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <div className="flex items-center justify-between rounded-xl px-4 py-2" style={inputStyle}>
        <span className="text-sm" style={{ color: p.muted }}>{t.count}</span>
        <div className="flex items-center gap-3" dir="ltr">
          <button type="button" onClick={() => setF({ ...f, count: Math.max(1, f.count - 1) })} className="grid h-8 w-8 place-items-center rounded-full" style={{ background: p.accent + '22' }}><Minus size={16} /></button>
          <motion.span key={f.count} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="w-6 text-center text-lg font-bold">{f.count}</motion.span>
          <button type="button" onClick={() => setF({ ...f, count: Math.min(20, f.count + 1) })} className="grid h-8 w-8 place-items-center rounded-full" style={{ background: p.accent + '22' }}><Plus size={16} /></button>
        </div>
      </div>
      <textarea className="h-20 w-full rounded-xl px-4 py-3 outline-none" style={inputStyle} placeholder={t.msg} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      {err && <p className="text-sm text-red-400">{err}</p>}
      <div className="grid grid-cols-3 gap-2">
        <motion.button whileTap={{ scale: 0.96 }} disabled={busy} onClick={() => send(true)} className="col-span-2 rounded-xl py-3 font-bold shadow-lg" style={{ background: `linear-gradient(135deg, ${p.accent2}, ${p.accent})`, color: p.dark ? p.card : '#fff' }}>{t.yes}</motion.button>
        <button disabled={busy} onClick={() => send(false)} className="rounded-xl py-3 text-sm" style={{ border: `1px solid ${p.accent}55`, color: p.muted }}>{t.no}</button>
      </div>
    </div>
  );
}

function Confetti({ colors }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {Array.from({ length: 50 }, (_, i) => (
        <motion.span key={i} className="absolute top-0 h-3 w-2 rounded-sm" style={{ left: `${(i * 41) % 100}%`, background: colors[i % colors.length] }}
          initial={{ y: -30, rotate: 0 }} animate={{ y: '110vh', rotate: 540 * (i % 2 ? 1 : -1), x: (i % 5) * 12 - 24 }} transition={{ duration: 2.5 + (i % 5) * 0.4, delay: (i % 12) * 0.06, ease: 'easeIn' }} />
      ))}
    </div>
  );
}

/**
 * الدعوة الكاملة.
 * mode: 'full' (صفحة الدعوة) | 'preview' (داخل المحرر، بدون شاشة فتح) | 'mini' (معاينة صغيرة ثابتة)
 */
export default function InvitationCard({ inv, mode = 'full', onRsvp, opened: openedProp }) {
  const design = designById(inv.design);
  const p = design.palette;
  const lang = inv.lang || 'ar';
  const t = UI[lang];
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  const f = inv.fields || {};
  const [opened, setOpened] = useState(mode !== 'full' || openedProp);
  const [muted, setMuted] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [qr, setQr] = useState('');
  const player = useRef(null);
  const animate = mode !== 'mini';
  const font = fontFor(design, lang);
  const text = invitationText(inv);
  const head = headline(inv);
  const nf = nameFont(f.font);
  const dp = dateParts(f.date, lang);
  const mapUrl = f.map || (f.venue || f.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${f.venue || ''} ${f.address || ''}`)}` : '');
  const initials = KINDS[inv.kind]?.couple ? [f.groom?.trim()[0], f.bride?.trim()[0]].filter(Boolean).join(lang === 'en' ? '&' : ' ') : (head || '').trim()[0];

  useEffect(() => () => player.current?.stop(), []);
  useEffect(() => { if (mode === 'full' && inv.slug) QRCode.toDataURL(`${location.origin}/inv/${inv.slug}`, { margin: 1, width: 240, color: { dark: '#111', light: '#fff' } }).then(setQr); }, [inv.slug, mode]);

  const open = () => {
    setOpened(true);
    if (inv.music) player.current = playMusic(inv.music);
  };
  const toggleMute = () => {
    if (muted) { player.current = playMusic(inv.music); setMuted(false); } else { player.current?.stop(); setMuted(true); }
  };
  const ics = () => {
    if (!f.date) return;
    const start = `${f.date.replace(/-/g, '')}T${(f.time || '18:00').replace(':', '')}00`;
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `DTSTART:${start}`, `SUMMARY:${KINDS[inv.kind]?.[lang] || ''} ${head}`, `LOCATION:${f.venue || ''} ${f.address || ''}`, `DESCRIPTION:${location.href}`, 'END:VEVENT', 'END:VCALENDAR'].join('\n');
    const a = document.createElement('a'); a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body); a.download = 'invitation.ics'; a.click();
  };
  const share = () => { const url = location.href; if (navigator.share) navigator.share({ title: head, url }).catch(() => {}); else navigator.clipboard?.writeText(url); };
  const submit = async (body) => { await onRsvp(body); if (body.attending) { setConfetti(true); setTimeout(() => setConfetti(false), 4000); } };

  const btnStyle = { border: `1px solid ${p.accent}66`, color: p.text };
  const stagger = (i) => (animate ? { initial: { opacity: 0, y: 24, filter: 'blur(6px)' }, animate: opened ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}, transition: { delay: 0.3 + i * 0.18, duration: 0.9, ease } } : {});
  const headStyle = design.lux
    ? { backgroundImage: foilCss(design.lux.foil, !!p.dark), WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: p.dark ? 'drop-shadow(0 2px 10px rgba(0,0,0,.35))' : 'drop-shadow(0 1px 0 rgba(255,255,255,.6))' }
    : p.dark
    ? { backgroundImage: `linear-gradient(180deg, ${p.accent2}, ${p.accent})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }
    : { color: p.accent };

  const card = (
    <div dir={dir} className={`relative mx-auto w-full overflow-hidden ${mode === 'mini' ? 'rounded-xl' : 'rounded-[1.75rem] shadow-2xl'}`}
      style={{ background: p.card, color: p.text, fontFamily: font, maxWidth: mode === 'mini' ? undefined : 440 }}>
      {design.lux ? <LuxArt design={design} animate={animate && opened} /> : <Ornament si={design.si} palette={p} animate={animate && opened} />}
      <div style={design.lux ? { paddingTop: `${design.lux.pad[0] * 100}%`, paddingInline: `${design.lux.pad[1] * 100}%`, paddingBottom: `${design.lux.pad[2] * 100}%` } : undefined} className={`relative z-10 text-center ${mode === 'mini' ? 'px-5 pb-6 pt-10' : 'px-8 pb-10 pt-16 sm:px-10'} ${design.si === 5 ? (mode === 'mini' ? '!px-9' : 'sm:px-16 px-14') : ''} ${design.si === 6 && mode !== 'mini' ? '!pt-24' : ''} ${design.si === 1 ? (mode === 'mini' ? '!pt-16 !px-7' : '!pt-28 !px-12') : ''}`}>
        {inv.guest && (
          <motion.div {...stagger(0)} className="mx-auto mb-4 w-fit rounded-2xl px-5 py-2" style={{ background: p.accent + '1c', border: `1px solid ${p.accent}55` }}>
            <p className="text-lg font-bold" style={{ color: p.accent }}>{({ ar: 'أهلاً وسهلاً', en: 'Dear', ku: 'بەخێربێیت' })[lang]} {inv.guest.name} 🤍</p>
            <p className="text-xs" style={{ color: p.muted }}>{({ ar: inv.guest.seats > 1 ? `الدعوة لكم ${inv.guest.seats} أشخاص` : 'هذي الدعوة خاصة بيك', en: inv.guest.seats > 1 ? `Reserved for ${inv.guest.seats} guests` : 'This invitation is just for you', ku: 'ئەم بانگهێشتە تایبەتە بە تۆ' })[lang]}</p>
          </motion.div>
        )}
        {inv.audience !== 'all' && <motion.p {...stagger(0)} className="mb-2 inline-block rounded-full px-3 py-0.5 text-xs" style={{ background: p.accent + '22', color: p.accent }}>{inv.audience === 'men' ? t.men : t.women}</motion.p>}
        {inv.header && <motion.p {...stagger(0)} className="mb-3 text-sm leading-7" style={{ color: p.muted, fontFamily: '"Amiri", serif' }}>{headerText(lang, inv.header)}</motion.p>}
        <motion.p {...stagger(1)} className="text-xs tracking-[0.3em]" style={{ color: p.muted }}>{KINDS[inv.kind]?.icon} {KINDS[inv.kind]?.[lang]}</motion.p>
        {inv.photo_url && mode !== 'mini' && (
          <motion.div {...stagger(1)} className="mx-auto my-5 h-36 w-36 overflow-hidden rounded-full p-1" style={{ background: `linear-gradient(135deg, ${p.accent2}, ${p.accent})` }}>
            <img src={inv.photo_url} alt="" className="h-full w-full rounded-full object-cover" />
          </motion.div>
        )}
        {head && (
          <motion.h1 {...stagger(2)} className={`my-4 ${mode === 'mini' ? 'text-2xl' : 'text-[2.6rem]'}`}
            style={{ ...headStyle, fontFamily: nf ? nf.css : lang === 'en' ? '"Great Vibes", cursive' : design.si === 4 ? '"Readex Pro", sans-serif' : '"Aref Ruqaa", "Amiri", serif', fontWeight: nf ? 'normal' : 700,
              fontSize: nf ? `${(mode === 'mini' ? 1.5 : 2.6) * nf.k}rem` : undefined, lineHeight: nf ? nf.lh : 1.25 }}>
            {head}
          </motion.h1>
        )}
        <motion.div {...stagger(3)}><Divider c={p.accent} /></motion.div>
        <motion.div {...stagger(4)} className={`whitespace-pre-line ${mode === 'mini' ? 'text-[11px] leading-5 line-clamp-5' : 'text-[1.12rem] leading-9'}`}>{text}</motion.div>

        {mode !== 'mini' && (
          <>
            {dp && (
              <motion.div {...stagger(5)} className="mx-auto mt-8 flex items-center justify-center gap-4">
                <div className="flex-1 border-y py-2 text-sm" style={{ borderColor: p.accent + '66' }}>{dp.day}</div>
                <div className="text-center"><p className="text-xs" style={{ color: p.muted }}>{dp.month}</p><p className="text-5xl font-bold leading-none" style={{ color: p.accent }}>{dp.num}</p><p className="text-xs" style={{ color: p.muted }}>{dp.year}</p></div>
                <div className="flex-1 border-y py-2 text-sm" style={{ borderColor: p.accent + '66' }}>{f.time ? `${t.at} ${timeLabel(f.time, lang)}` : '—'}</div>
              </motion.div>
            )}
            {(f.venue || f.address) && (
              <motion.div {...stagger(6)} className="mt-6">
                <p className="text-xs" style={{ color: p.muted }}>{t.place}</p>
                <p className="mt-1 text-lg font-bold">{f.venue}</p>
                {f.address && <p className="text-sm" style={{ color: p.muted }}>{f.address}</p>}
              </motion.div>
            )}
            {f.note && <motion.p {...stagger(6)} className="mt-4 text-sm italic" style={{ color: p.muted }}>{f.note}</motion.p>}
            {dp && <motion.div {...stagger(7)} className="mt-6"><Countdown date={f.date} time={f.time} t={t} p={p} /></motion.div>}
            <motion.div {...stagger(8)} className="no-print mt-6 flex flex-wrap justify-center gap-2">
              {mapUrl && <a href={mapUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm" style={btnStyle}><MapPin size={15} /> {t.map}</a>}
              {f.date && <button onClick={ics} className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm" style={btnStyle}><CalendarPlus size={15} /> {t.calendar}</button>}
              {mode === 'full' && <button onClick={share} className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm" style={btnStyle}><Share2 size={15} /> {t.share}</button>}
              {mode === 'full' && <button onClick={() => window.print()} className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm" style={btnStyle}><Printer size={15} /> {t.print}</button>}
            </motion.div>
            {inv.rsvp && onRsvp && (
              <motion.div {...stagger(9)} className="no-print mt-8 rounded-2xl p-5" style={{ background: p.accent + '10', border: `1px solid ${p.accent}33` }}>
                <p className="mb-4 text-lg font-bold" style={{ color: p.accent }}>{t.rsvp}</p>
                {inv.rsvpFull ? <p className="text-sm" style={{ color: p.muted }}>{t.full}</p> : <Rsvp inv={inv} t={t} p={p} onSubmit={submit} />}
              </motion.div>
            )}
            {inv.siblings?.length > 0 && (
              <div className="no-print mt-6">
                <p className="mb-2 text-xs" style={{ color: p.muted }}>{t.also}</p>
                <div className="flex flex-wrap justify-center gap-2">{inv.siblings.map((s) => <a key={s.slug} href={`/inv/${s.slug}`} className="rounded-full px-3 py-1.5 text-sm" style={btnStyle}>{KINDS[s.kind]?.icon} {KINDS[s.kind]?.[lang]}</a>)}</div>
              </div>
            )}
            {qr && <img src={qr} alt="" className="print-only mx-auto mt-6 h-24 w-24" />}
          </>
        )}
      </div>
    </div>
  );

  if (mode === 'mini') return card;

  return (
    <div className={`relative ${mode === 'full' ? 'min-h-screen px-3 py-8 sm:py-14' : 'rounded-3xl p-3 sm:p-6'}`} style={{ background: `linear-gradient(160deg, ${p.bg[0]}, ${p.bg[1]})` }}>
      {animate && <Particles color={p.accent} />}
      <AnimatePresence>{mode === 'full' && !opened && <Opener design={design} onOpen={open} label={t.open} initials={initials} />}</AnimatePresence>
      {confetti && <Confetti colors={[p.accent, p.accent2, '#ffffff', p.muted]} />}
      <motion.div initial={mode === 'full' ? { opacity: 0, scale: 0.92, y: 40 } : false} animate={opened ? { opacity: 1, scale: 1, y: 0 } : {}} transition={{ duration: 1, ease }}>{card}</motion.div>
      {mode === 'full' && inv.music && opened && (
        <button onClick={toggleMute} className="no-print fixed bottom-5 left-5 z-40 grid h-12 w-12 place-items-center rounded-full shadow-xl" style={{ background: p.accent, color: p.card }} aria-label="الصوت">
          {muted ? <VolumeX size={20} /> : <motion.span animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 1.2, repeat: Infinity }}><Volume2 size={20} /></motion.span>}
        </button>
      )}
      {mode === 'full' && (
        <a href="/azima" className="no-print mx-auto mt-8 block w-fit rounded-full px-4 py-2 text-xs" style={{ color: p.muted, border: `1px solid ${p.accent}33` }}>
          {inv.premium ? '✦ ' : '✦ '}{t.made}
        </a>
      )}
    </div>
  );
}
