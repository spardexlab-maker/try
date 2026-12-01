import { createElement, useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { luxTree } from './lux';

const render = (node, i) => createElement(node.t, { key: i, ...node.a }, ...node.c.map(render));

// خلفية التصميم الفاخر: تقيس حجم الكارت وترسم الزخرفة بالبكسل + لمعة فويل متحركة
export default function LuxArt({ design, animate }) {
  const ref = useRef(null);
  const [size, setSize] = useState(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => { const { width, height } = e.contentRect; setSize((o) => (o && Math.abs(o.w - width) < 1 && Math.abs(o.h - height) < 1 ? o : { w: width, h: height })); });
    ro.observe(el); return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 overflow-hidden">
      {size && size.w > 0 && (
        <motion.svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} className="absolute inset-0"
          initial={animate ? { opacity: 0, scale: 1.04 } : false} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}>
          {luxTree(design.lux, size.w, size.h, uid).map(render)}
        </motion.svg>
      )}
      {animate && (
        <motion.div className="absolute inset-y-0 w-1/2" style={{ background: 'linear-gradient(105deg, transparent 20%, rgba(255,246,214,.22) 45%, rgba(255,255,255,.35) 50%, rgba(255,246,214,.22) 55%, transparent 80%)', mixBlendMode: 'overlay' }}
          initial={{ x: '-120%' }} animate={{ x: '320%' }} transition={{ duration: 3.2, delay: 1.2, repeat: Infinity, repeatDelay: 4, ease: 'easeInOut' }} />
      )}
    </div>
  );
}
