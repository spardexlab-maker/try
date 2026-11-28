import { motion } from 'framer-motion';

// زخارف SVG لكل نمط — تُلوَّن حسب لوحة الألوان، وتُرسم بحركة عند الفتح
const draw = (animate, delay = 0) => (animate
  ? { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 2.2, delay, ease: 'easeInOut' } }
  : {});

function Corner({ c, animate, rot, pos }) {
  return (
    <svg viewBox="0 0 100 100" className={`absolute h-[26%] w-[26%] ${pos}`} style={{ transform: `rotate(${rot}deg)` }} fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round">
      <motion.path {...draw(animate)} d="M96 4 C70 4 58 14 58 30 C58 42 70 46 76 38 C82 30 74 22 67 27 C62 31 64 38 70 38" />
      <motion.path {...draw(animate, 0.2)} d="M96 4 C96 30 86 42 70 42 C58 42 52 52 52 62 C52 72 62 74 66 68" />
      <motion.path {...draw(animate, 0.4)} d="M96 4 L96 60 M40 4 L96 4" strokeWidth="0.8" />
      <motion.circle {...draw(animate, 0.6)} cx="88" cy="12" r="3" fill={c} />
    </svg>
  );
}

function Flower({ c, c2, x, y, s = 1, animate, delay = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
    <motion.g initial={animate ? { scale: 0, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ delay, duration: 1.2, type: 'spring' }}>
      {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-11" rx="7" ry="12" fill={c2} opacity="0.75" transform={`rotate(${r})`} />)}
      <circle r="5" fill={c} />
      <ellipse cx="18" cy="10" rx="5" ry="12" fill={c} opacity="0.35" transform="rotate(-50 18 10)" />
      <ellipse cx="-18" cy="12" rx="5" ry="12" fill={c} opacity="0.35" transform="rotate(50 -18 12)" />
    </motion.g>
    </g>
  );
}

export function Ornament({ si, palette, animate }) {
  const c = palette.accent, c2 = palette.accent2;
  switch (si) {
    case 0: // كلاسيك
      return (
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-3 rounded-[1.2rem] border" style={{ borderColor: c + '99' }} />
          <div className="absolute inset-[18px] rounded-[1rem] border" style={{ borderColor: c + '44' }} />
          <Corner c={c} animate={animate} rot={0} pos="right-1 top-1" />
          <Corner c={c} animate={animate} rot={-90} pos="left-1 top-1" />
          <Corner c={c} animate={animate} rot={90} pos="bottom-1 right-1" />
          <Corner c={c} animate={animate} rot={180} pos="bottom-1 left-1" />
        </div>
      );
    case 1: // قنطرة
      return (
        <div className="pointer-events-none absolute inset-0 flex flex-col pb-3 pt-2">
          <svg viewBox="0 0 400 240" className="w-full shrink-0" fill="none" stroke={c}>
            <motion.path {...draw(animate)} strokeWidth="2.5" d="M24 241 V200 Q24 92 200 18 Q376 92 376 200 V241" />
            <motion.path {...draw(animate, 0.3)} strokeWidth="1.2" opacity="0.6" d="M40 241 V206 Q40 106 200 38 Q360 106 360 206 V241" />
            <motion.path {...draw(animate, 0.8)} strokeWidth="1.5" d="M192 18 L200 4 L208 18" />
          </svg>
          <div className="relative flex-1">
            <div className="absolute inset-y-0 border-x-[2.5px]" style={{ borderColor: c, left: '6%', right: '6%' }} />
            <div className="absolute inset-y-0 border-x opacity-60" style={{ borderColor: c, left: '10%', right: '10%' }} />
            <div className="absolute bottom-0 h-[2.5px]" style={{ background: c, left: '6%', right: '6%' }} />
          </div>
        </div>
      );
    case 2: // ورود
      return (
        <div className="pointer-events-none absolute inset-0">
          <svg viewBox="0 0 160 160" className="absolute right-0 top-0 w-[42%]">
            <Flower c={c} c2={c2} x={125} y={30} s={1.5} animate={animate} />
            <Flower c={c} c2={c2} x={78} y={14} s={0.85} animate={animate} delay={0.2} />
            <Flower c={c} c2={c2} x={148} y={82} s={0.75} animate={animate} delay={0.35} />
          </svg>
          <svg viewBox="0 0 160 160" className="absolute bottom-0 left-0 w-[42%]">
            <Flower c={c} c2={c2} x={35} y={130} s={1.5} animate={animate} delay={0.3} />
            <Flower c={c} c2={c2} x={82} y={146} s={0.85} animate={animate} delay={0.45} />
            <Flower c={c} c2={c2} x={12} y={78} s={0.75} animate={animate} delay={0.55} />
          </svg>
        </div>
      );
    case 3: // زخرفة إسلامية
      return (
        <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-3.5 rounded-xl border-[1.5px]" style={{ borderColor: c }} />
        <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
          <defs>
            <pattern id={`geo${c.slice(1)}`} width="44" height="44" patternUnits="userSpaceOnUse">
              <g fill="none" stroke={c} strokeWidth="0.8" opacity="0.22">
                <rect x="10" y="10" width="24" height="24" />
                <rect x="10" y="10" width="24" height="24" transform="rotate(45 22 22)" />
                <circle cx="22" cy="22" r="4" />
                <path d="M0 22 H6 M38 22 H44 M22 0 V6 M22 38 V44" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#geo${c.slice(1)})`} />
        </svg>
        </div>
      );
    case 4: // عصري
      return (
        <div className="pointer-events-none absolute inset-0">
          <motion.div className="absolute left-8 right-8 top-8 h-px" style={{ background: c }} initial={animate ? { scaleX: 0 } : false} animate={{ scaleX: 1 }} transition={{ duration: 1.4 }} />
          <motion.div className="absolute bottom-8 left-8 right-8 h-px" style={{ background: c }} initial={animate ? { scaleX: 0 } : false} animate={{ scaleX: 1 }} transition={{ duration: 1.4, delay: 0.2 }} />
          <div className="absolute left-1/2 top-[26px] h-3 w-3 -translate-x-1/2 rotate-45" style={{ background: c }} />
          <div className="absolute bottom-[26px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45" style={{ background: c }} />
        </div>
      );
    case 5: // شناشيل بغدادية
      return (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 400 640" preserveAspectRatio="none">
          <defs>
            <pattern id={`lat${c.slice(1)}`} width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M8 0 L16 8 L8 16 L0 8 Z" fill="none" stroke={c} strokeWidth="1" opacity="0.55" />
            </pattern>
          </defs>
          {[[8, 46], [346, 46]].map(([x, w], i) => (
            <motion.g key={i} initial={animate ? { opacity: 0, x: i ? 30 : -30 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1.2, delay: 0.2 }}>
              <rect x={x} y="60" width={w} height="520" fill={`url(#lat${c.slice(1)})`} stroke={c} strokeWidth="1.5" />
              <path d={`M${x - 4} 60 L${x + w / 2} 30 L${x + w + 4} 60 Z`} fill={c} opacity="0.85" />
              <rect x={x - 4} y="580" width={w + 8} height="8" fill={c} opacity="0.85" />
            </motion.g>
          ))}
        </svg>
      );
    case 6: // فخم
      return (
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-2 rounded-[1.4rem] border-[3px]" style={{ borderColor: c }} />
          <div className="absolute inset-[14px] rounded-[1.1rem] border" style={{ borderColor: c + '88' }} />
          <svg viewBox="0 0 120 70" className="absolute left-1/2 top-0 w-36 -translate-x-1/2" fill="none" stroke={c}>
            <motion.g initial={animate ? { rotate: -90, opacity: 0 } : false} animate={{ rotate: 0, opacity: 1 }} transition={{ duration: 1.6 }} style={{ originX: '60px', originY: '40px' }}>
              {Array.from({ length: 24 }, (_, i) => <line key={i} x1="60" y1="40" x2={60 + 30 * Math.cos((i * Math.PI) / 12)} y2={40 + 30 * Math.sin((i * Math.PI) / 12)} strokeWidth="0.6" opacity="0.6" />)}
            </motion.g>
            <circle cx="60" cy="40" r="16" fill={palette.card} strokeWidth="1.5" />
            <circle cx="60" cy="40" r="11" strokeWidth="0.8" />
            <path d="M60 31 L63 40 L60 49 L57 40 Z" fill={c} />
          </svg>
        </div>
      );
    case 7: // ألوان مائية
    default:
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {[[-15, -10, 60, c2, 0.55], [55, -12, 45, c, 0.3], [60, 70, 60, c2, 0.5], [-20, 78, 45, c, 0.25]].map(([l, t, s, col, o], i) => (
            <motion.div key={i} className="absolute rounded-full" style={{ left: `${l}%`, top: `${t}%`, width: `${s}%`, aspectRatio: '1', background: col, opacity: o, filter: 'blur(28px)' }}
              initial={animate ? { scale: 0.3, opacity: 0 } : false} animate={{ scale: 1, opacity: o }} transition={{ duration: 2, delay: i * 0.2 }} />
          ))}
        </div>
      );
  }
}

// زخرفة فاصلة صغيرة بين الفقرات
export function Divider({ c }) {
  return (
    <svg viewBox="0 0 200 20" className="mx-auto my-3 w-40" fill="none" stroke={c}>
      <path d="M10 10 H80 M120 10 H190" strokeWidth="1" />
      <path d="M100 2 L108 10 L100 18 L92 10 Z" fill={c} />
      <circle cx="86" cy="10" r="2" fill={c} /><circle cx="114" cy="10" r="2" fill={c} />
    </svg>
  );
}
