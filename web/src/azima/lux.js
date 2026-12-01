// «المجموعة الفاخرة» — 24 تصميم مرسوم بالكامل (مو تركيبات): زخارف ذهبية بلمعة فويل حقيقية.
// كل تصميم دالة ترسم شجرة SVG بإحداثيات البكسل لعرض/ارتفاع الكارت، وتشتغل نفسها بالويب والتطبيق.
// عقدة الشجرة: { t: 'path', a: {...attrs}, c: [children] }

const n = (t, a = {}, ...c) => ({ t, a, c: c.flat().filter(Boolean) });
const g = (a, ...c) => n('g', a, ...c);
const P = (d, a = {}) => n('path', { d, ...a });
const C = (cx, cy, r, a = {}) => n('circle', { cx, cy, r, ...a });
const R = (x, y, width, height, a = {}) => n('rect', { x, y, width, height, ...a });
const f2 = (v) => Math.round(v * 100) / 100;
const tr = (x, y, sc = 1, rot = 0, fx = 1, fy = 1) => `translate(${f2(x)} ${f2(y)})${rot ? ` rotate(${rot})` : ''} scale(${f2(sc * fx)} ${f2(sc * fy)})`;

// ── ألوان الفويل (ذهب، ذهب وردي، فضة، شمبانيا، نحاس)
export const FOILS = {
  gold: ['#6e4f17', '#b8902f', '#f6e3a0', '#c79a3a', '#fff4c8', '#a07726', '#e7c66c', '#6e4f17'],
  rose: ['#6b3a33', '#b9786a', '#f6d1c3', '#c48a7a', '#fbe3d8', '#a2665a', '#e7b1a1', '#6b3a33'],
  silver: ['#50565e', '#a9b0b8', '#f4f6f8', '#b8bfc7', '#ffffff', '#858c94', '#d9dee3', '#50565e'],
  champagne: ['#7a6748', '#c2ab80', '#f3e6c8', '#cdb68a', '#fff6e2', '#a48d64', '#e3d0a8', '#7a6748'],
  copper: ['#5e2c14', '#b06a3b', '#f1b98c', '#c07444', '#ffd8b8', '#8d4e2a', '#e09a6b', '#5e2c14'],
};
export const foilCss = (k, dark = true) => (dark
  ? `linear-gradient(115deg, ${FOILS[k].slice(0, 6).join(', ')})`
  : `linear-gradient(115deg, ${[0, 1, 5, 0, 1, 5].map((i) => FOILS[k][i]).join(', ')})`); // على الخلفيات الفاتحة: درجات أغمق للوضوح

function rng(seed) { // mulberry32 — نفس الرسم كل مرة
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ── زخارف قابلة لإعادة الاستخدام (مرسومة داخل صندوق 100×100 ثم تُكبَّر)
const scrollCorner = (st, fl) => [
  P('M3 62 C3 28 28 3 62 3', { ...st, strokeWidth: 1.2 }),
  P('M3 74 C3 34 34 3 74 3', { ...st, strokeWidth: 0.6, opacity: 0.6 }),
  P('M10 94 C10 62 22 42 40 31 C54 23 70 23 76 33 C82 43 74 53 64 51 C56 49 56 39 64 39', st),
  P('M94 10 C62 10 42 22 31 40 C23 54 23 70 33 76 C43 82 53 74 51 64 C49 56 39 56 39 64', st),
  P('M40 31 C46 18 58 13 68 15 C59 20 50 26 40 31Z', fl), P('M31 40 C18 46 13 58 15 68 C20 59 26 50 31 40Z', fl),
  P('M22 22 C30 14 40 12 48 14 C40 16 32 20 26 26Z', fl), P('M22 22 C14 30 12 40 14 48 C16 40 20 32 26 26Z', fl),
  C(12, 12, 4.2, fl), C(25, 7.5, 1.8, fl), C(7.5, 25, 1.8, fl), C(76, 33, 1.6, fl), C(33, 76, 1.6, fl),
];
const leaf = (x, y, len, ang, fl, rib) => g({ transform: `translate(${f2(x)} ${f2(y)}) rotate(${f2(ang)})` },
  P(`M0 0 C${f2(len * 0.3)} ${f2(-len * 0.28)} ${f2(len * 0.75)} ${f2(-len * 0.22)} ${f2(len)} 0 C${f2(len * 0.75)} ${f2(len * 0.22)} ${f2(len * 0.3)} ${f2(len * 0.28)} 0 0Z`, fl),
  rib && P(`M0 0 L${f2(len * 0.9)} 0`, rib));
function rosette(cx, cy, r, k, fl, st, inner = 0.42) {
  const out = [];
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2, b = a + Math.PI / k, b2 = a - Math.PI / k;
    const tip = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const c1 = [cx + r * 0.62 * Math.cos(b), cy + r * 0.62 * Math.sin(b)], c2 = [cx + r * 0.62 * Math.cos(b2), cy + r * 0.62 * Math.sin(b2)];
    out.push(P(`M${f2(cx)} ${f2(cy)} Q${f2(c1[0])} ${f2(c1[1])} ${f2(tip[0])} ${f2(tip[1])} Q${f2(c2[0])} ${f2(c2[1])} ${f2(cx)} ${f2(cy)}Z`, fl));
  }
  out.push(C(cx, cy, r * inner, st || fl));
  return out;
}
function starPath(cx, cy, R1, R2, k, rot = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < k * 2; i++) { const r = i % 2 ? R2 : R1; const a = rot + (i * Math.PI) / k; d += `${i ? 'L' : 'M'}${f2(cx + r * Math.cos(a))} ${f2(cy + r * Math.sin(a))} `; }
  return d + 'Z';
}
function rose(x, y, r, petal, dark, light) { // وردة متفتحة: طبقات بتلات
  const out = [];
  for (let L = 0; L < 3; L++) {
    const rr = r * (1 - L * 0.28), k = 5 + L;
    for (let i = 0; i < k; i++) {
      const a = (i / k) * 360 + L * 23;
      out.push(n('ellipse', { cx: 0, cy: f2(-rr * 0.52), rx: f2(rr * 0.42), ry: f2(rr * 0.55), fill: L === 2 ? dark : petal, opacity: 0.92 - L * 0.1, transform: `translate(${f2(x)} ${f2(y)}) rotate(${f2(a)})`, stroke: light, strokeWidth: 0.6 }));
    }
  }
  out.push(P(`M${f2(x - r * 0.18)} ${f2(y)} a${f2(r * 0.18)} ${f2(r * 0.18)} 0 1 1 ${f2(r * 0.22)} ${f2(r * 0.12)} a${f2(r * 0.1)} ${f2(r * 0.1)} 0 1 1 ${f2(-r * 0.1)} ${f2(-r * 0.12)}`, { fill: 'none', stroke: light, strokeWidth: 1 }));
  return out;
}
const pearls = (pts, r, fill) => pts.map(([x, y]) => C(x, y, r, { fill }));
const along = (x1, y1, x2, y2, step) => { const L = Math.hypot(x2 - x1, y2 - y1), k = Math.max(1, Math.floor(L / step)); return Array.from({ length: k + 1 }, (_, i) => [x1 + ((x2 - x1) * i) / k, y1 + ((y2 - y1) * i) / k]); };
const frame = (w, h, inset, a, r = 0) => R(inset, inset, w - inset * 2, h - inset * 2, { fill: 'none', rx: r, ...a });
const corners = (w, h, size, pad, kids) => [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].map(([x, y, fx, fy]) =>
  g({ transform: tr(x + fx * pad, y + fy * pad, size / 100, 0, fx, fy) }, ...kids));

// ── الخلفيات
const radialBg = (u, w, h, c1, c2) => [
  n('defs', {}, n('radialGradient', { id: u + 'bg', cx: '50%', cy: '35%', r: '75%' }, n('stop', { offset: '0', stopColor: c1 }), n('stop', { offset: '1', stopColor: c2 }))),
  R(0, 0, w, h, { fill: `url(#${u}bg)` }),
];
const linearBg = (u, w, h, c1, c2) => [
  n('defs', {}, n('linearGradient', { id: u + 'lb', x1: 0, y1: 0, x2: 0, y2: 1 }, n('stop', { offset: '0', stopColor: c1 }), n('stop', { offset: '1', stopColor: c2 }))),
  R(0, 0, w, h, { fill: `url(#${u}lb)` }),
];
const tile = (u, id, size, kids, w, h, opacity = 1) => [
  n('defs', {}, n('pattern', { id: u + id, width: size, height: size, patternUnits: 'userSpaceOnUse' }, ...kids)),
  R(0, 0, w, h, { fill: `url(#${u + id})`, opacity }),
];
const glow = (u, id, cx, cy, r, col, op) => [
  n('defs', {}, n('radialGradient', { id: u + id, cx: '50%', cy: '50%', r: '50%' }, n('stop', { offset: '0', stopColor: col, stopOpacity: op }), n('stop', { offset: '1', stopColor: col, stopOpacity: 0 }))),
  C(cx, cy, r, { fill: `url(#${u + id})` }),
];

// ── التصاميم
// pad: هوامش النص كنسبة من العرض (top, x, bottom)
const D = [];
const add = (name, palette, foil, pad, draw, opening = 0) => D.push({ name, palette: { ...palette, foil }, foil, pad, draw, opening });

// 1) الملكي الأسود
add('الملكي الأسود', { bg: ['#050404', '#17120a'], card: '#0d0b08', accent: '#d9b45a', accent2: '#f6e3a0', text: '#f3ead6', muted: '#b4a582', dark: true }, 'gold', [0.3, 0.13, 0.2],
  ({ w, h, s, F, u }) => {
    const st = { fill: 'none', stroke: F, strokeWidth: 1.4, strokeLinecap: 'round' }, fl = { fill: F };
    return [
      ...radialBg(u, w, h, '#1d170d', '#070605'),
      ...tile(u, 'dm', 46 * s, [P(`M${23 * s} ${4 * s} C${30 * s} ${14 * s} ${30 * s} ${20 * s} ${23 * s} ${26 * s} C${16 * s} ${20 * s} ${16 * s} ${14 * s} ${23 * s} ${4 * s}Z`, { fill: '#d9b45a', opacity: 0.06 })], w, h),
      frame(w, h, 10 * s, { stroke: F, strokeWidth: 2.2 * s }), frame(w, h, 16 * s, { stroke: F, strokeWidth: 0.7 * s, opacity: 0.7 }),
      ...corners(w, h, 120 * s, 6 * s, scrollCorner(st, fl)),
      g({ transform: tr(w / 2, 62 * s, s) },
        ...rosette(0, 0, 30, 12, { fill: F, opacity: 0.9 }, { fill: '#0d0b08', stroke: F, strokeWidth: 1.2 }, 0.45),
        C(0, 0, 6, fl), P('M-90 0 H-40 M40 0 H90', { stroke: F, strokeWidth: 1 }), C(-94, 0, 2.5, fl), C(94, 0, 2.5, fl)),
      g({ transform: tr(w / 2, h - 40 * s, s) }, P('M-70 0 C-40 -14 -20 -14 0 0 C20 -14 40 -14 70 0', st), C(0, 0, 4, fl), P('M-8 8 L0 16 L8 8 L0 0Z', fl)),
    ];
  }, 0);

// 2) بوابة عشتار — طابوق مزجج أزرق ووريدات بابلية
add('بوابة عشتار', { bg: ['#061633', '#0f2d63'], card: '#0d2a5c', accent: '#e8c46a', accent2: '#fff1c2', text: '#f4f1e8', muted: '#b9c6e0', dark: true }, 'gold', [0.36, 0.12, 0.26],
  ({ w, h, s, F, u }) => {
    const bw = 34 * s, bh = 14 * s;
    const band = (y) => {
      const out = [R(0, y - 22 * s, w, 44 * s, { fill: '#0a1f47' }), P(`M0 ${y - 22 * s} H${w} M0 ${y + 22 * s} H${w}`, { stroke: F, strokeWidth: 2 * s })];
      const k = Math.max(4, Math.round(w / (46 * s)));
      for (let i = 0; i < k; i++) {
        const x = (w / k) * (i + 0.5);
        out.push(...rosette(x, y, 15 * s, 8, { fill: '#f7f3e6' }, { fill: F }, 0.36));
        out.push(C(x, y, 17 * s, { fill: 'none', stroke: F, strokeWidth: 1.2 * s }));
      }
      return out;
    };
    const step = 22 * s, merl = [];
    for (let x = 0; x < w; x += step * 2) merl.push(P(`M${f2(x)} ${f2(12 * s)} V${f2(4 * s)} H${f2(x + step * 0.5)} V${f2(-2 * s)} H${f2(x + step)} V${f2(4 * s)} H${f2(x + step * 1.5)} V${f2(12 * s)}Z`, { fill: F }));
    return [
      ...linearBg(u, w, h, '#123a7a', '#0a2351'),
      ...tile(u, 'br', bw, [R(0, 0, bw, bh, { fill: 'none', stroke: '#2c5bb0', strokeWidth: 0.8, opacity: 0.55 }), R(-bw / 2, bh, bw, bh, { fill: 'none', stroke: '#2c5bb0', strokeWidth: 0.8, opacity: 0.55 }), R(bw / 2, bh, bw, bh, { fill: 'none', stroke: '#2c5bb0', strokeWidth: 0.8, opacity: 0.55 })], w, h),
      ...glow(u, 'gl', w / 2, h * 0.42, w * 0.7, '#3d73d6', 0.35),
      g({ transform: `translate(0 ${f2(6 * s)})` }, ...merl), R(0, 18 * s, w, 2 * s, { fill: F }),
      ...band(64 * s), ...band(h - 52 * s),
      frame(w, h, 14 * s, { stroke: F, strokeWidth: 1 * s, opacity: 0.6 }),
    ];
  }, 1);

// 3) تذهيب — مخطوطة مذهبة بلازورد
add('تذهيب', { bg: ['#efe5cf', '#dccaa3'], card: '#fbf6ea', accent: '#a57a24', accent2: '#d6b25e', text: '#2c2418', muted: '#7a6a4c' }, 'gold', [0.42, 0.15, 0.22],
  ({ w, h, s, F, u }) => {
    const lap = '#1f3f8a', fl = { fill: F }, st = { fill: 'none', stroke: F, strokeWidth: 1.2 * s };
    const sh = (cx, cy, r) => [
      C(cx, cy, r, { fill: lap }), C(cx, cy, r, { fill: 'none', stroke: F, strokeWidth: 3 * s }),
      ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return C(cx + (r + 7 * s) * Math.cos(a), cy + (r + 7 * s) * Math.sin(a), 6 * s, { fill: F }); }),
      ...rosette(cx, cy, r * 0.82, 12, { fill: F, opacity: 0.95 }, { fill: lap, stroke: F, strokeWidth: 1.5 * s }, 0.34),
      C(cx, cy, r * 0.14, { fill: '#c0392b' }),
    ];
    const bandK = Math.round(h / (26 * s));
    return [
      ...radialBg(u, w, h, '#fffaf0', '#f1e6cd'),
      R(10 * s, 10 * s, w - 20 * s, h - 20 * s, { fill: 'none', stroke: lap, strokeWidth: 12 * s }),
      frame(w, h, 4 * s, { stroke: F, strokeWidth: 1.6 * s }), frame(w, h, 16 * s, { stroke: F, strokeWidth: 1.6 * s }),
      ...Array.from({ length: bandK }, (_, i) => { const y = 16 * s + i * ((h - 32 * s) / bandK); return [C(10 * s, y, 2.2 * s, fl), C(w - 10 * s, y, 2.2 * s, fl)]; }).flat(),
      ...Array.from({ length: Math.round(w / (26 * s)) }, (_, i) => { const x = 16 * s + i * 26 * s; return [C(x, 10 * s, 2.2 * s, fl), C(x, h - 10 * s, 2.2 * s, fl)]; }).flat(),
      ...sh(w / 2, 86 * s, 44 * s),
      P(`M${w / 2 - 150 * s} ${86 * s} H${w / 2 - 62 * s} M${w / 2 + 62 * s} ${86 * s} H${w / 2 + 150 * s}`, st),
      ...[[34, 34], [w / s - 34, 34], [34, h / s - 34], [w / s - 34, h / s - 34]].map(([x, y]) => rosette(x * s, y * s, 13 * s, 8, { fill: lap }, { fill: F }, 0.4)).flat(),
      g({ transform: tr(w / 2, h - 42 * s, s) }, ...rosette(0, 0, 16, 8, { fill: lap }, { fill: F }, 0.4), P('M-110 0 H-24 M24 0 H110', st)),
    ];
  }, 0);

// 4) شمسة نجمية — زمرد وذهب بنجوم ثمانية
add('شمسة نجمية', { bg: ['#021f18', '#073b2e'], card: '#06372c', accent: '#e2c06c', accent2: '#f8e8b3', text: '#f1ebd8', muted: '#a7c2b5', dark: true }, 'gold', [0.42, 0.13, 0.18],
  ({ w, h, s, F, u }) => {
    const t = 60 * s;
    return [
      ...radialBg(u, w, h, '#0b4a3b', '#032a21'),
      ...tile(u, 'st', t, [P(starPath(t / 2, t / 2, t * 0.34, t * 0.2, 8, 0), { fill: 'none', stroke: '#e2c06c', strokeWidth: 0.8 }), P(`M0 ${t / 2} H${t * 0.16} M${t * 0.84} ${t / 2} H${t} M${t / 2} 0 V${t * 0.16} M${t / 2} ${t * 0.84} V${t}`, { stroke: '#e2c06c', strokeWidth: 0.8 })], w, h, 0.18),
      frame(w, h, 12 * s, { stroke: F, strokeWidth: 2 * s }), frame(w, h, 18 * s, { stroke: F, strokeWidth: 0.7 * s }),
      g({ transform: tr(w / 2, 92 * s, s) },
        C(0, 0, 66, { fill: '#06372c', stroke: F, strokeWidth: 1.4 }),
        P(starPath(0, 0, 62, 44, 16), { fill: 'none', stroke: F, strokeWidth: 1.4 }),
        P(starPath(0, 0, 44, 22, 8, 0), { fill: F, opacity: 0.95 }),
        P(starPath(0, 0, 44, 22, 8, Math.PI / 8), { fill: 'none', stroke: F, strokeWidth: 1.2 }),
        C(0, 0, 12, { fill: '#06372c', stroke: F, strokeWidth: 1.4 }), C(0, 0, 4, { fill: F })),
      ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([fx, fy]) => P(starPath(fx > 0 ? 36 * s : w - 36 * s, fy > 0 ? 36 * s : h - 36 * s, 14 * s, 7 * s, 8, 0), { fill: F })),
      g({ transform: tr(w / 2, h - 36 * s, s) }, P(starPath(0, 0, 16, 8, 8, 0), { fill: F }), P('M-120 0 H-24 M24 0 H120', { stroke: F, strokeWidth: 1.2 })),
    ];
  }, 0);

// 5) قصر الحمراء — قوس أندلسي مفصّص وأعمدة
add('قصر الحمراء', { bg: ['#ebdcc4', '#d6bf98'], card: '#f8f0e1', accent: '#9c6b2c', accent2: '#cfa463', text: '#3a2a17', muted: '#80694a' }, 'champagne', [0.5, 0.2, 0.18],
  ({ w, h, s, F, u }) => {
    const L = 34 * s, Rr = w - 34 * s, top = 26 * s, spring = 200 * s, cx = w / 2;
    const k = 7, rad = (Rr - L) / 2;
    let d = `M${f2(L)} ${f2(h - 26 * s)} V${f2(spring)} `;
    for (let i = 0; i < k; i++) { // أقواس صغيرة على نصف دائرة كبيرة
      const a2 = Math.PI - (Math.PI * (i + 1)) / k;
      const x2 = cx + rad * Math.cos(a2), y2 = spring - (spring - top) * Math.sin(a2);
      d += `A${f2(rad / k * 1.35)} ${f2(rad / k * 1.35)} 0 0 1 ${f2(x2)} ${f2(y2)} `;
    }
    d += `V${f2(h - 26 * s)}`;
    return [
      ...radialBg(u, w, h, '#fffaf1', '#f0e2c9'),
      ...tile(u, 'zl', 28 * s, [P(starPath(14 * s, 14 * s, 9 * s, 4.5 * s, 8, 0), { fill: '#9c6b2c', opacity: 0.08 })], w, h),
      P(d, { fill: 'none', stroke: F, strokeWidth: 3 * s }),
      P(d, { fill: 'none', stroke: F, strokeWidth: 1 * s, opacity: 0.6, transform: `translate(0 ${f2(10 * s)}) scale(1 1)` }),
      ...[L - 12 * s, Rr - 4 * s].map((x) => [R(x, spring, 16 * s, h - spring - 26 * s, { fill: 'none', stroke: F, strokeWidth: 1.4 * s }), R(x - 4 * s, spring - 10 * s, 24 * s, 10 * s, { fill: F }), R(x - 4 * s, h - 30 * s, 24 * s, 8 * s, { fill: F }),
        ...along(x + 8 * s, spring + 16 * s, x + 8 * s, h - 40 * s, 18 * s).map(([px, py]) => P(`M${f2(px - 4 * s)} ${f2(py)} L${f2(px)} ${f2(py - 5 * s)} L${f2(px + 4 * s)} ${f2(py)} L${f2(px)} ${f2(py + 5 * s)}Z`, { fill: F, opacity: 0.7 }))]).flat(),
      g({ transform: tr(cx, top - 6 * s, s) }, P('M-10 0 L0 -14 L10 0 L0 6Z', { fill: F }), C(0, -20, 3, { fill: F })),
      R(L - 20 * s, h - 22 * s, Rr - L + 40 * s, 3 * s, { fill: F }),
    ];
  }, 1);

// 6) وردة الحب — ورد بلون الذهب الوردي
add('وردة الحب', { bg: ['#f7e3e1', '#efc9c6'], card: '#fdf4f2', accent: '#a8645a', accent2: '#e0a99d', text: '#4a2a27', muted: '#93665f' }, 'rose', [0.4, 0.14, 0.32],
  ({ w, h, s, F, u }) => {
    const cluster = (x, y, sc, flip) => g({ transform: tr(x, y, sc * s, 0, flip, 1) },
      leaf(-60, 20, 70, 200, { fill: '#8aa37f', opacity: 0.85 }, { stroke: '#5e7a55', strokeWidth: 0.8 }),
      leaf(10, 40, 66, 120, { fill: '#9db592', opacity: 0.85 }, { stroke: '#5e7a55', strokeWidth: 0.8 }),
      leaf(30, -10, 60, -30, { fill: '#8aa37f', opacity: 0.85 }, { stroke: '#5e7a55', strokeWidth: 0.8 }),
      ...rose(0, 0, 44, '#f2b8b0', '#c97a70', '#fff2ef'),
      ...rose(-62, -26, 28, '#f7cdc6', '#d48b80', '#fff2ef'),
      ...rose(48, 38, 24, '#eebab1', '#c27368', '#fff2ef'),
      ...[[-30, 50], [70, -10], [-90, 10]].map(([px, py]) => C(px, py, 4, { fill: F })));
    return [
      ...radialBg(u, w, h, '#fffaf9', '#f6e1dd'),
      ...glow(u, 'g1', w * 0.9, 0, w * 0.6, '#f0b7ae', 0.45), ...glow(u, 'g2', 0, h, w * 0.6, '#f0b7ae', 0.45),
      frame(w, h, 14 * s, { stroke: F, strokeWidth: 1.6 * s }, 10 * s), frame(w, h, 20 * s, { stroke: F, strokeWidth: 0.6 * s, opacity: 0.7 }, 8 * s),
      cluster(w - 40 * s, 52 * s, 0.95, 1), cluster(40 * s, h - 60 * s, 1.05, -1),
    ];
  }, 0);

// 7) رخام كرارا — رخام أبيض بعروق ذهبية
add('رخام كرارا', { bg: ['#e9e7e3', '#d6d3cd'], card: '#f8f7f4', accent: '#a5874a', accent2: '#d9bf80', text: '#232220', muted: '#77736b' }, 'gold', [0.24, 0.14, 0.18],
  ({ w, h, s, F, u }) => {
    const r = rng(7), veins = [];
    for (let i = 0; i < 9; i++) {
      let x = r() * w, y = r() * h * 0.2 - 20; let d = `M${f2(x)} ${f2(y)}`;
      for (let j = 0; j < 6; j++) { const nx = x + (r() - 0.4) * w * 0.5, ny = y + h * (0.12 + r() * 0.12); d += ` Q${f2(x + (r() - 0.5) * w * 0.4)} ${f2((y + ny) / 2)} ${f2(nx)} ${f2(ny)}`; x = nx; y = ny; }
      veins.push(P(d, { fill: 'none', stroke: i % 3 === 0 ? F : '#9b9892', strokeWidth: (i % 3 === 0 ? 1.4 : 0.6 + r()) * s, opacity: i % 3 === 0 ? 0.75 : 0.35 }));
    }
    const br = 46 * s;
    return [
      ...radialBg(u, w, h, '#ffffff', '#ecebe7'), ...veins,
      ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([fx, fy]) => { const x = fx > 0 ? 18 * s : w - 18 * s, y = fy > 0 ? 18 * s : h - 18 * s; return [P(`M${f2(x)} ${f2(y + fy * br)} V${f2(y)} H${f2(x + fx * br)}`, { fill: 'none', stroke: F, strokeWidth: 3 * s }), P(`M${f2(x + fx * 8 * s)} ${f2(y + fy * (br - 14 * s))} V${f2(y + fy * 8 * s)} H${f2(x + fx * (br - 14 * s))}`, { fill: 'none', stroke: F, strokeWidth: 1 * s }), C(x + fx * 8 * s, y + fy * 8 * s, 3 * s, { fill: F })]; }).flat(),
      P(`M${w / 2 - 50 * s} ${46 * s} H${w / 2 + 50 * s}`, { stroke: F, strokeWidth: 1.2 * s }), P(`M${w / 2} ${38 * s} L${w / 2 + 8 * s} ${46 * s} L${w / 2} ${54 * s} L${w / 2 - 8 * s} ${46 * s}Z`, { fill: F }),
    ];
  }, 0);

// 8) ديكو غاتسبي — مراوح ذهبية وخطوط آرت ديكو
add('ديكو غاتسبي', { bg: ['#050505', '#151515'], card: '#0b0b0b', accent: '#d8b260', accent2: '#f7e2a3', text: '#f2ecdd', muted: '#a99f88', dark: true }, 'gold', [0.42, 0.16, 0.3],
  ({ w, h, s, F, u }) => {
    const fan = (cx, cy, r, up) => {
      const out = [];
      for (let i = 0; i <= 18; i++) { const a = Math.PI + (Math.PI * i) / 18; const sgn = up ? 1 : -1; out.push(P(`M${f2(cx)} ${f2(cy)} L${f2(cx + r * Math.cos(a))} ${f2(cy + sgn * r * Math.sin(a))}`, { stroke: F, strokeWidth: (i % 3 ? 0.7 : 1.6) * s })); }
      [0.45, 0.7, 1].forEach((k) => out.push(P(`M${f2(cx - r * k)} ${f2(cy)} A${f2(r * k)} ${f2(r * k)} 0 0 ${up ? 1 : 0} ${f2(cx + r * k)} ${f2(cy)}`, { fill: 'none', stroke: F, strokeWidth: 1.4 * s })));
      return out;
    };
    const step = (x, y, fx, fy) => P(`M${f2(x)} ${f2(y + fy * 90 * s)} V${f2(y + fy * 30 * s)} H${f2(x + fx * 12 * s)} V${f2(y + fy * 12 * s)} H${f2(x + fx * 30 * s)} V${f2(y)} H${f2(x + fx * 90 * s)}`, { fill: 'none', stroke: F, strokeWidth: 1.6 * s });
    return [
      R(0, 0, w, h, { fill: '#0b0b0b' }),
      ...tile(u, 'ln', 14 * s, [P(`M${7 * s} 0 V${14 * s}`, { stroke: '#d8b260', strokeWidth: 0.5, opacity: 0.12 })], w, h),
      frame(w, h, 10 * s, { stroke: F, strokeWidth: 1.2 * s }),
      step(20 * s, 20 * s, 1, 1), step(w - 20 * s, 20 * s, -1, 1), step(20 * s, h - 20 * s, 1, -1), step(w - 20 * s, h - 20 * s, -1, -1),
      ...fan(w / 2, 120 * s, 92 * s, false), R(w / 2 - 110 * s, 120 * s, 220 * s, 2 * s, { fill: F }),
      ...fan(w / 2, h - 30 * s, 70 * s, true),
      P(starPath(w / 2, 120 * s, 10 * s, 4 * s, 4), { fill: F }),
    ];
  }, 1);

// 9) الطاووس — ريش طاووس فيروزي وذهبي
add('الطاووس', { bg: ['#032322', '#0a3e3c'], card: '#06302f', accent: '#e1c16a', accent2: '#f7e6ad', text: '#eef3ef', muted: '#9fc3bd', dark: true }, 'gold', [0.3, 0.14, 0.26],
  ({ w, h, s, F, u }) => {
    const feather = (x, y, len, ang) => {
      const out = [P(`M0 0 Q${f2(len * 0.5)} ${f2(-len * 0.06)} ${f2(len)} 0`, { fill: 'none', stroke: F, strokeWidth: 1.2 })];
      for (let i = 2; i < 18; i++) { const t = i / 18, px = len * t, k = (len * 0.16) * Math.sin(Math.PI * t) + 6; out.push(P(`M${f2(px)} 0 L${f2(px + k * 0.6)} ${f2(-k)} M${f2(px)} 0 L${f2(px + k * 0.6)} ${f2(k)}`, { stroke: '#3fa79b', strokeWidth: 0.7, opacity: 0.8 })); }
      out.push(n('ellipse', { cx: len * 0.86, cy: 0, rx: len * 0.12, ry: len * 0.09, fill: '#0f6d64' }), n('ellipse', { cx: len * 0.87, cy: 0, rx: len * 0.08, ry: len * 0.06, fill: F }), n('ellipse', { cx: len * 0.88, cy: 0, rx: len * 0.045, ry: len * 0.035, fill: '#123d7a' }), C(len * 0.885, 0, len * 0.015, { fill: '#05201f' }));
      return g({ transform: `translate(${f2(x)} ${f2(y)}) rotate(${ang})` }, ...out);
    };
    return [
      ...radialBg(u, w, h, '#0d4a47', '#031f1e'),
      frame(w, h, 12 * s, { stroke: F, strokeWidth: 1.4 * s }, 12 * s),
      ...[-6, 14, 34, 54].map((a, i) => feather(w + 10 * s, -10 * s, (190 - i * 18) * s, 180 - a - 10)),
      ...[-6, 14, 34, 54].map((a, i) => feather(-10 * s, h + 10 * s, (190 - i * 18) * s, -a + 10 - 10)),
      ...glow(u, 'g', w / 2, h * 0.45, w * 0.55, '#2aa092', 0.25),
    ];
  }, 0);

// 10) لآلئ — خيوط لؤلؤ على كحلي
add('لآلئ', { bg: ['#08101f', '#16284a'], card: '#0e1a33', accent: '#dfe5ee', accent2: '#ffffff', text: '#eef2f8', muted: '#a3b3cc', dark: true }, 'silver', [0.36, 0.14, 0.2],
  ({ w, h, s, F, u }) => {
    const pr = `url(#${u}pr)`;
    const sw = []; for (let i = 0; i < 3; i++) for (let j = 0; j <= 14; j++) { const t = j / 14; sw.push([(w / 3) * (i + t), 22 * s + 34 * s * Math.sin(Math.PI * t)]); }
    return [
      ...radialBg(u, w, h, '#1b3160', '#0a1428'),
      n('defs', {}, n('radialGradient', { id: u + 'pr', cx: '35%', cy: '30%', r: '70%' }, n('stop', { offset: '0', stopColor: '#ffffff' }), n('stop', { offset: '0.6', stopColor: '#e4e7ee' }), n('stop', { offset: '1', stopColor: '#8f9bb3' }))),
      ...pearls(along(16 * s, 16 * s, 16 * s, h - 16 * s, 11 * s), 4.2 * s, pr), ...pearls(along(w - 16 * s, 16 * s, w - 16 * s, h - 16 * s, 11 * s), 4.2 * s, pr),
      ...pearls(along(16 * s, h - 16 * s, w - 16 * s, h - 16 * s, 11 * s), 4.2 * s, pr),
      ...pearls(sw, 3.6 * s, pr), ...[w / 3, (2 * w) / 3].map((x) => g({}, C(x, 22 * s, 7 * s, { fill: pr }), P(`M${f2(x)} ${f2(30 * s)} V${f2(64 * s)}`, { stroke: F, strokeWidth: 1 * s }), n('ellipse', { cx: x, cy: 72 * s, rx: 6 * s, ry: 9 * s, fill: pr }))),
      g({ transform: tr(w / 2, 92 * s, s) }, n('ellipse', { cx: 0, cy: 0, rx: 12, ry: 16, fill: pr }), P('M0 -16 V-50', { stroke: F, strokeWidth: 1 })),
    ];
  }, 0);

// 11) دانتيل العروس — حواف دانتيل ولؤلؤ
add('دانتيل العروس', { bg: ['#f3eee6', '#e6dccd'], card: '#fffdfa', accent: '#a08a5c', accent2: '#d2bf93', text: '#3a3326', muted: '#83775f' }, 'champagne', [0.28, 0.16, 0.2],
  ({ w, h, s, F, u }) => {
    const sc = 16 * s, lace = [];
    const edge = (horizontal, pos, len, dir) => {
      const k = Math.floor(len / sc);
      let d = horizontal ? `M0 ${f2(pos)}` : `M${f2(pos)} 0`;
      for (let i = 0; i < k; i++) {
        const a = (i + 1) * (len / k);
        d += horizontal ? ` A${f2(len / k / 2)} ${f2(len / k / 2)} 0 0 ${dir > 0 ? 1 : 0} ${f2(a)} ${f2(pos)}` : ` A${f2(len / k / 2)} ${f2(len / k / 2)} 0 0 ${dir > 0 ? 0 : 1} ${f2(pos)} ${f2(a)}`;
        const m = (i + 0.5) * (len / k);
        lace.push(horizontal ? C(m, pos + dir * (len / k) * 0.28, 1.8 * s, { fill: F }) : C(pos + dir * (len / k) * 0.28, m, 1.8 * s, { fill: F }));
      }
      return P(d, { fill: 'none', stroke: F, strokeWidth: 1.2 * s });
    };
    const net = tile(u, 'nt', 10 * s, [P(`M0 0 L${10 * s} ${10 * s} M${10 * s} 0 L0 ${10 * s}`, { stroke: '#a08a5c', strokeWidth: 0.4, opacity: 0.35 })], w, h);
    return [
      ...radialBg(u, w, h, '#ffffff', '#f6f0e6'),
      g({}, ...net.slice(0, 1), R(0, 0, w, 30 * s, { fill: `url(#${u}nt)` }), R(0, h - 30 * s, w, 30 * s, { fill: `url(#${u}nt)` }), R(0, 0, 30 * s, h, { fill: `url(#${u}nt)` }), R(w - 30 * s, 0, 30 * s, h, { fill: `url(#${u}nt)` })),
      edge(true, 30 * s, w, 1), edge(true, h - 30 * s, w, -1), edge(false, 30 * s, h, 1), edge(false, w - 30 * s, h, -1), ...lace,
      frame(w, h, 40 * s, { stroke: F, strokeWidth: 0.6 * s }),
      g({ transform: tr(w / 2, 62 * s, s) }, P('M0 10 C-16 -6 -34 6 -20 20 L0 36 L20 20 C34 6 16 -6 0 10Z', { fill: 'none', stroke: F, strokeWidth: 1.4 }), C(0, 0, 3, { fill: F }), P('M-80 18 H-44 M44 18 H80', { stroke: F, strokeWidth: 1 })),
    ];
  }, 0);

// 12) إكليل الغار — إكليل ذهبي على أخضر مريمي
add('إكليل الغار', { bg: ['#dfe7d6', '#c7d4ba'], card: '#f2f5ee', accent: '#8a7334', accent2: '#c8ae64', text: '#283024', muted: '#66745c' }, 'gold', [0.48, 0.15, 0.2],
  ({ w, h, s, F, u }) => {
    const cx = w / 2, cy = 96 * s, r = 66 * s, out = [];
    for (const side of [-1, 1]) {
      out.push(P(`M${f2(cx)} ${f2(cy + r)} A${f2(r)} ${f2(r)} 0 0 ${side > 0 ? 0 : 1} ${f2(cx + side * r * Math.sin(2.6))} ${f2(cy - r * Math.cos(2.6) * -1)}`, { fill: 'none', stroke: F, strokeWidth: 1.4 * s }));
      for (let i = 0; i < 13; i++) {
        const a = Math.PI / 2 + side * (0.2 + i * 0.2); const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        const deg = (a * 180) / Math.PI + (side > 0 ? 90 : -90);
        out.push(leaf(x, y, 22 * s, deg - side * 35, { fill: F }), leaf(x, y, 20 * s, deg + 180 + side * 35 + 180 - 180, { fill: F, opacity: 0.8 }));
      }
    }
    return [
      ...radialBg(u, w, h, '#fafcf7', '#e5ecdd'),
      frame(w, h, 14 * s, { stroke: F, strokeWidth: 1.2 * s }), frame(w, h, 19 * s, { stroke: F, strokeWidth: 0.5 * s }),
      ...out, P(`M${f2(cx - 10 * s)} ${f2(cy + r + 4 * s)} q${f2(10 * s)} ${f2(10 * s)} ${f2(20 * s)} 0`, { fill: 'none', stroke: F, strokeWidth: 2 * s }),
      g({ transform: tr(w / 2, h - 44 * s, s) }, leaf(0, 0, 40, 180, { fill: F }), leaf(0, 0, 40, 0, { fill: F }), C(0, 0, 4, { fill: F })),
    ];
  }, 1);

// 13) نخيل الرافدين — سعف نخيل وشمس
add('نخيل الرافدين', { bg: ['#efe0c4', '#dcc497'], card: '#f7eedc', accent: '#8b6a2b', accent2: '#c9a45c', text: '#33291a', muted: '#7b6747' }, 'gold', [0.3, 0.15, 0.3],
  ({ w, h, s, F, u }) => {
    const frond = (x, y, len, ang, col) => {
      const out = [P(`M0 0 Q${f2(len * 0.5)} ${f2(-len * 0.18)} ${f2(len)} ${f2(len * 0.06)}`, { fill: 'none', stroke: col, strokeWidth: 1.6 })];
      for (let i = 3; i < 26; i++) { const t = i / 26, px = len * t, py = -len * 0.18 * 4 * t * (1 - t) * 0.5 + len * 0.06 * t * t, k = len * 0.24 * Math.sin(Math.PI * Math.min(1, t * 1.15)); out.push(P(`M${f2(px)} ${f2(py)} q${f2(k * 0.4)} ${f2(-k * 0.5)} ${f2(k * 0.9)} ${f2(-k)} M${f2(px)} ${f2(py)} q${f2(k * 0.4)} ${f2(k * 0.3)} ${f2(k * 0.9)} ${f2(k * 0.85)}`, { fill: 'none', stroke: col, strokeWidth: 1 })); }
      return g({ transform: `translate(${f2(x)} ${f2(y)}) rotate(${ang})` }, ...out);
    };
    return [
      ...linearBg(u, w, h, '#fbf4e6', '#efdfc0'),
      ...glow(u, 'sun', w / 2, 64 * s, 120 * s, '#f2c46d', 0.55), C(w / 2, 64 * s, 30 * s, { fill: 'none', stroke: F, strokeWidth: 1.6 * s }),
      ...Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return P(`M${f2(w / 2 + 38 * s * Math.cos(a))} ${f2(64 * s + 38 * s * Math.sin(a))} L${f2(w / 2 + (i % 2 ? 46 : 54) * s * Math.cos(a))} ${f2(64 * s + (i % 2 ? 46 : 54) * s * Math.sin(a))}`, { stroke: F, strokeWidth: 1.2 * s }); }),
      frond(-6 * s, h - 110 * s, 150 * s, -40, '#6f7d3c'), frond(-6 * s, h - 80 * s, 140 * s, -12, '#7f8d48'), frond(4 * s, h - 40 * s, 120 * s, 12, '#6f7d3c'),
      g({ transform: `translate(${w} 0) scale(-1 1)` }, frond(-6 * s, h - 110 * s, 150 * s, -40, '#6f7d3c'), frond(-6 * s, h - 80 * s, 140 * s, -12, '#7f8d48'), frond(4 * s, h - 40 * s, 120 * s, 12, '#6f7d3c')),
      P(`M0 ${f2(h - 22 * s)} H${w}`, { stroke: F, strokeWidth: 2 * s }), frame(w, h, 10 * s, { stroke: F, strokeWidth: 0.8 * s }),
    ];
  }, 0);

// 14) ليالي بغداد — هلال ونجوم وفوانيس
add('ليالي بغداد', { bg: ['#0a0618', '#21133f'], card: '#140c2b', accent: '#e8c46e', accent2: '#fff0c4', text: '#f3edff', muted: '#b3a6d4', dark: true }, 'gold', [0.46, 0.14, 0.18],
  ({ w, h, s, F, u }) => {
    const r = rng(14), stars = Array.from({ length: 40 }, () => C(r() * w, r() * h, (0.6 + r() * 1.4) * s, { fill: '#fff6dc', opacity: 0.3 + r() * 0.6 }));
    const lantern = (x, len, sc) => g({ transform: tr(x, 0, sc * s) },
      P(`M0 0 V${len}`, { stroke: F, strokeWidth: 1 }),
      g({ transform: `translate(0 ${len})` }, P('M-6 0 H6 L4 -6 H-4Z', { fill: F }), P('M-12 2 H12 L16 14 L12 44 H-12 L-16 14Z', { fill: '#f6c15c', opacity: 0.35, stroke: F, strokeWidth: 1.4 }),
        P('M-12 2 L0 44 M12 2 L0 44 M-16 14 H16', { stroke: F, strokeWidth: 0.8 }), P('M-8 44 H8 L4 52 H-4Z', { fill: F }), C(0, 56, 2.5, { fill: F })));
    return [
      ...radialBg(u, w, h, '#2a1854', '#0b0719'), ...stars,
      ...glow(u, 'mg', w * 0.78, 64 * s, 60 * s, '#ffe7a6', 0.35),
      P(`M${f2(w * 0.78 + 18 * s)} ${f2(40 * s)} A${f2(28 * s)} ${f2(28 * s)} 0 1 0 ${f2(w * 0.78 + 18 * s)} ${f2(92 * s)} A${f2(22 * s)} ${f2(22 * s)} 0 1 1 ${f2(w * 0.78 + 18 * s)} ${f2(40 * s)}Z`, { fill: F }),
      lantern(w * 0.16, 70, 1), lantern(w * 0.32, 40, 0.8), lantern(w * 0.5, 96, 0.9),
      ...[[0.62, 0.12], [0.9, 0.22], [0.08, 0.3]].map(([x, y]) => P(starPath(w * x, h * y * 0.5, 6 * s, 2.4 * s, 4), { fill: F })),
      frame(w, h, 10 * s, { stroke: F, strokeWidth: 1 * s, opacity: 0.8 }),
      P(`M0 ${f2(h - 20 * s)} ${Array.from({ length: 12 }, (_, i) => `Q${f2((w / 12) * (i + 0.5))} ${f2(h - 34 * s)} ${f2((w / 12) * (i + 1))} ${f2(h - 20 * s)}`).join(' ')}`, { fill: 'none', stroke: F, strokeWidth: 1.4 * s }),
    ];
  }, 1);

// 15) كليم كردي — أشرطة كليم بالأحمر والكحلي والذهبي
add('كليم كردي', { bg: ['#efe4d0', '#dcc7a3'], card: '#f8f1e3', accent: '#9e2b25', accent2: '#d9a35a', text: '#2d2219', muted: '#7d6a55' }, 'gold', [0.36, 0.14, 0.28],
  ({ w, h, s, F, u }) => {
    const red = '#9e2b25', navy = '#1f2f57', cream = '#f8f1e3';
    const band = (y, H) => {
      const out = [R(0, y, w, H, { fill: red }), R(0, y + 4 * s, w, 2 * s, { fill: F }), R(0, y + H - 6 * s, w, 2 * s, { fill: F })];
      const k = Math.max(4, Math.round(w / (40 * s))), dw = w / k;
      for (let i = 0; i < k; i++) {
        const x = dw * (i + 0.5), cy = y + H / 2, a = H * 0.36;
        out.push(P(`M${f2(x)} ${f2(cy - a)} L${f2(x + dw * 0.42)} ${f2(cy)} L${f2(x)} ${f2(cy + a)} L${f2(x - dw * 0.42)} ${f2(cy)}Z`, { fill: navy }));
        out.push(P(`M${f2(x)} ${f2(cy - a * 0.6)} L${f2(x + dw * 0.25)} ${f2(cy)} L${f2(x)} ${f2(cy + a * 0.6)} L${f2(x - dw * 0.25)} ${f2(cy)}Z`, { fill: cream }));
        out.push(P(`M${f2(x)} ${f2(cy - a * 0.26)} L${f2(x + dw * 0.1)} ${f2(cy)} L${f2(x)} ${f2(cy + a * 0.26)} L${f2(x - dw * 0.1)} ${f2(cy)}Z`, { fill: F }));
        out.push(P(`M${f2(x + dw * 0.5)} ${f2(cy - 5 * s)} V${f2(cy + 5 * s)} M${f2(x + dw * 0.5 - 5 * s)} ${f2(cy)} H${f2(x + dw * 0.5 + 5 * s)}`, { stroke: cream, strokeWidth: 2 * s }));
      }
      return out;
    };
    const fringe = (y, dir) => Array.from({ length: Math.round(w / (6 * s)) }, (_, i) => P(`M${f2(i * 6 * s + 3 * s)} ${f2(y)} v${f2(dir * 10 * s)}`, { stroke: '#d9c7a6', strokeWidth: 1.6 * s }));
    return [
      ...radialBg(u, w, h, '#fffaf0', '#efe3cc'),
      ...fringe(0, 1), ...band(10 * s, 58 * s), ...band(h - 68 * s, 58 * s), ...fringe(h, -1),
      ...tile(u, 'kl', 36 * s, [P(`M${18 * s} ${8 * s} L${28 * s} ${18 * s} L${18 * s} ${28 * s} L${8 * s} ${18 * s}Z`, { fill: 'none', stroke: red, strokeWidth: 0.8, opacity: 0.12 })], w, h),
      R(10 * s, 76 * s, 3 * s, h - 152 * s, { fill: F }), R(w - 13 * s, 76 * s, 3 * s, h - 152 * s, { fill: F }),
    ];
  }, 0);

// 16) سجادة فارسية — إطار سجادة بالخمري والذهبي
add('سجادة فارسية', { bg: ['#2e070e', '#561424'], card: '#4a0f19', accent: '#e6c272', accent2: '#fae6b2', text: '#fbeee2', muted: '#d7aea6', dark: true }, 'gold', [0.36, 0.2, 0.22],
  ({ w, h, s, F, u }) => {
    const bw = 30 * s, motif = [];
    const per = (x1, y1, x2, y2) => along(x1, y1, x2, y2, 22 * s).forEach(([x, y]) => motif.push(P(starPath(x, y, 7 * s, 3 * s, 4, 0), { fill: F }), C(x, y, 1.8 * s, { fill: '#7a1a2b' })));
    per(bw / 2 + 8 * s, bw / 2 + 8 * s, w - bw / 2 - 8 * s, bw / 2 + 8 * s); per(bw / 2 + 8 * s, h - bw / 2 - 8 * s, w - bw / 2 - 8 * s, h - bw / 2 - 8 * s);
    per(bw / 2 + 8 * s, bw / 2 + 30 * s, bw / 2 + 8 * s, h - bw / 2 - 30 * s); per(w - bw / 2 - 8 * s, bw / 2 + 30 * s, w - bw / 2 - 8 * s, h - bw / 2 - 30 * s);
    return [
      ...radialBg(u, w, h, '#6b1a2b', '#3a0a13'),
      R(8 * s, 8 * s, w - 16 * s, h - 16 * s, { fill: 'none', stroke: '#1d2b52', strokeWidth: bw }),
      frame(w, h, 8 * s - bw / 2 + bw, { stroke: F, strokeWidth: 1.6 * s }), frame(w, h, 8 * s - bw / 2, { stroke: F, strokeWidth: 1.6 * s }),
      ...motif,
      g({ transform: tr(w / 2, 104 * s, s) },
        n('ellipse', { cx: 0, cy: 0, rx: 70, ry: 46, fill: '#1d2b52', stroke: F, strokeWidth: 2 }),
        ...rosette(0, 0, 36, 10, { fill: F }, { fill: '#7a1a2b', stroke: F, strokeWidth: 1.4 }, 0.35),
        P('M-70 0 H-96 M70 0 H96', { stroke: F, strokeWidth: 1.4 }), P(starPath(-100, 0, 8, 3, 4), { fill: F }), P(starPath(100, 0, 8, 3, 4), { fill: F })),
      ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([fx, fy]) => P(`M${f2(fx > 0 ? 38 * s : w - 38 * s)} ${f2(fy > 0 ? 38 * s : h - 38 * s)} l${f2(fx * 46 * s)} 0 a${f2(46 * s)} ${f2(46 * s)} 0 0 ${fx * fy > 0 ? 1 : 0} ${f2(-fx * 46 * s)} ${f2(fy * 46 * s)}Z`, { fill: '#1d2b52', stroke: F, strokeWidth: 1.4 * s })),
    ];
  }, 1);

// 17) زنبق عثماني — زنبق وقرنفل بأسلوب إزنيق
add('زنبق عثماني', { bg: ['#ecf0f6', '#d2dcec'], card: '#fbfcfe', accent: '#1f4fa0', accent2: '#5b86cf', text: '#1a2440', muted: '#5c6a88' }, 'gold', [0.32, 0.15, 0.32],
  ({ w, h, s, F, u }) => {
    const cob = '#1f4fa0', red = '#c8402e', grn = '#2f7a5b';
    const tulip = (x, y, sc, rot) => g({ transform: tr(x, y, sc * s, rot) },
      P('M0 0 C-4 -30 -2 -60 0 -80', { fill: 'none', stroke: grn, strokeWidth: 2.2 }),
      leaf(0, -20, 46, -130, { fill: grn }), leaf(0, -34, 40, -50, { fill: grn }),
      P('M0 -80 C-16 -84 -20 -104 -14 -122 C-8 -110 -4 -104 0 -112 C4 -104 8 -110 14 -122 C20 -104 16 -84 0 -80Z', { fill: red, stroke: F, strokeWidth: 1 }),
      P('M0 -82 C-6 -92 -6 -104 0 -112 C6 -104 6 -92 0 -82Z', { fill: cob }));
    const carnation = (x, y, sc, rot) => g({ transform: tr(x, y, sc * s, rot) },
      P('M0 0 V-60', { stroke: grn, strokeWidth: 2 }), leaf(0, -16, 34, -150, { fill: grn }),
      P('M-22 -60 C-24 -80 -14 -90 -12 -78 C-8 -94 8 -94 12 -78 C14 -90 24 -80 22 -60Z', { fill: cob, stroke: F, strokeWidth: 1 }),
      P('M-14 -62 C-14 -74 -6 -80 0 -70 C6 -80 14 -74 14 -62Z', { fill: red }), P('M-24 -58 H24', { stroke: F, strokeWidth: 2 }));
    const sp = (fx, fy, x, y) => g({ transform: `translate(${f2(x)} ${f2(y)}) scale(${fx} ${fy})` }, tulip(0, 0, 1.05, 125), carnation(0, 0, 0.95, 150), tulip(0, 0, 0.85, 170), carnation(0, 0, 0.8, 100));
    return [
      ...radialBg(u, w, h, '#ffffff', '#eef2f9'),
      R(6 * s, 6 * s, w - 12 * s, h - 12 * s, { fill: 'none', stroke: cob, strokeWidth: 7 * s }), frame(w, h, 14 * s, { stroke: F, strokeWidth: 1.4 * s }),
      ...along(6 * s, 6 * s, w - 6 * s, 6 * s, 20 * s).map(([x, y]) => C(x, y, 1.6 * s, { fill: '#fff' })), ...along(6 * s, h - 6 * s, w - 6 * s, h - 6 * s, 20 * s).map(([x, y]) => C(x, y, 1.6 * s, { fill: '#fff' })),
      sp(1, 1, 22 * s, 22 * s), sp(-1, -1, w - 22 * s, h - 22 * s),
      g({ transform: tr(w / 2, 44 * s, s) }, P(starPath(0, 0, 12, 5, 6), { fill: red, stroke: F, strokeWidth: 1 }), C(0, 0, 3, { fill: F })),
    ];
  }, 0);

// 18) هندسة ذهبية — خطوط هندسية رفيعة عصرية
add('هندسة ذهبية', { bg: ['#0b0b0b', '#1d1d1d'], card: '#141414', accent: '#d6b56d', accent2: '#f4e2ae', text: '#efebe3', muted: '#9e978a', dark: true }, 'gold', [0.32, 0.17, 0.24],
  ({ w, h, s, F, u }) => {
    const cx = w / 2, top = 30 * s, rr = 70 * s, hex = (r, rot) => Array.from({ length: 6 }, (_, i) => { const a = rot + (i * Math.PI) / 3; return `${i ? 'L' : 'M'}${f2(cx + r * Math.cos(a))} ${f2(top + rr + r * Math.sin(a))}`; }).join(' ') + 'Z';
    return [
      ...radialBg(u, w, h, '#232323', '#0c0c0c'),
      P(hex(rr, -Math.PI / 2), { fill: 'none', stroke: F, strokeWidth: 1.2 * s }), P(hex(rr * 0.8, 0), { fill: 'none', stroke: F, strokeWidth: 0.7 * s }),
      P(`M${f2(cx)} ${f2(top - 10 * s)} V${f2(top + 2 * rr + 10 * s)}`, { stroke: F, strokeWidth: 0.6 * s }),
      P(`M18 ${f2(top + rr)} H${f2(cx - rr - 6 * s)} M${f2(cx + rr + 6 * s)} ${f2(top + rr)} H${f2(w - 18 * s)}`, { stroke: F, strokeWidth: 0.8 * s }),
      P(`M${f2(18 * s)} ${f2(top + rr)} V${f2(h - 18 * s)} H${f2(w - 18 * s)} V${f2(top + rr)}`, { fill: 'none', stroke: F, strokeWidth: 1.2 * s }),
      P(`M${f2(28 * s)} ${f2(top + rr + 20 * s)} V${f2(h - 28 * s)} H${f2(w - 28 * s)} V${f2(top + rr + 20 * s)}`, { fill: 'none', stroke: F, strokeWidth: 0.5 * s }),
      ...[[18, top / s + rr / s], [w / s - 18, top / s + rr / s], [18, h / s - 18], [w / s - 18, h / s - 18]].map(([x, y]) => P(`M${f2(x * s)} ${f2(y * s - 5 * s)} L${f2(x * s + 5 * s)} ${f2(y * s)} L${f2(x * s)} ${f2(y * s + 5 * s)} L${f2(x * s - 5 * s)} ${f2(y * s)}Z`, { fill: F })),
      C(cx, top + rr, 4 * s, { fill: F }),
    ];
  }, 1);

// 19) مندالا — مندالا ذهب وردي على بنفسجي
add('مندالا', { bg: ['#1a0814', '#3a1530'], card: '#2b1020', accent: '#e8b4a2', accent2: '#ffe0d4', text: '#fbeef0', muted: '#d1a9b8', dark: true }, 'rose', [0.56, 0.14, 0.18],
  ({ w, h, s, F, u }) => {
    const cx = w / 2, cy = 112 * s, out = [];
    [[92, 24, 0.9], [74, 16, 1], [56, 12, 1], [38, 8, 1]].forEach(([r, k, op], L) => {
      for (let i = 0; i < k; i++) {
        const a = (i / k) * 360 + (L % 2 ? 180 / k : 0);
        out.push(g({ transform: `translate(${f2(cx)} ${f2(cy)}) rotate(${f2(a)}) scale(${f2(s)})` },
          P(`M0 ${-r + 26} C${-r * 0.12} ${-r + 14} ${-r * 0.1} ${-r + 2} 0 ${-r} C${r * 0.1} ${-r + 2} ${r * 0.12} ${-r + 14} 0 ${-r + 26}Z`, { fill: L % 2 ? F : 'none', stroke: F, strokeWidth: 1, opacity: op }),
          C(0, -r - 5, L === 0 ? 2.2 : 1.4, { fill: F })));
      }
      out.push(C(cx, cy, (r - 26) * s, { fill: 'none', stroke: F, strokeWidth: 0.8 * s, opacity: 0.8 }));
    });
    return [
      ...radialBg(u, w, h, '#4a1c3d', '#1c0916'), ...glow(u, 'mg', cx, cy, 140 * s, '#e8b4a2', 0.22),
      ...out, P(starPath(cx, cy, 12 * s, 6 * s, 8), { fill: F }),
      frame(w, h, 12 * s, { stroke: F, strokeWidth: 1 * s }, 14 * s),
      g({ transform: tr(w / 2, h - 34 * s, s) }, ...rosette(0, 0, 12, 8, { fill: F }, { fill: '#2b1020', stroke: F, strokeWidth: 1 }, 0.4), P('M-100 0 H-20 M20 0 H100', { stroke: F, strokeWidth: 1 })),
    ];
  }, 0);

// 20) أزهار مائية — ألوان مائية ناعمة وأغصان ذهبية
add('أزهار مائية', { bg: ['#f7efe8', '#ecdcd0'], card: '#fffaf6', accent: '#a7735a', accent2: '#d9a98e', text: '#3b2a22', muted: '#8b6f62' }, 'champagne', [0.34, 0.15, 0.3],
  ({ w, h, s, F, u }) => {
    const blobs = [[0.05, 0.03, 0.55, '#f6b9a6'], [0.32, -0.02, 0.32, '#cdb6e6'], [0.98, 0.98, 0.6, '#f3c4b4'], [0.7, 1.02, 0.34, '#b9d3c2'], [-0.02, 0.2, 0.3, '#b9d3c2'], [1.02, 0.8, 0.3, '#cdb6e6']];
    const sprig = (x, y, sc, rot) => g({ transform: tr(x, y, sc * s, rot) }, P('M0 0 C20 -20 40 -30 80 -34', { fill: 'none', stroke: F, strokeWidth: 1.4 }),
      ...[10, 26, 42, 58].map((t, i) => [leaf(t, -t * 0.4, 20, -70, { fill: F, opacity: 0.85 }), leaf(t + 4, -t * 0.42, 18, 20, { fill: F, opacity: 0.7 })]).flat(), C(82, -34, 3, { fill: F }));
    return [
      R(0, 0, w, h, { fill: '#fffaf6' }),
      ...blobs.map(([x, y, r, c], i) => glow(u, 'b' + i, x * w, y * h, r * w, c, 0.75)).flat(),
      ...blobs.slice(0, 3).map(([x, y, r, c], i) => glow(u, 'c' + i, x * w + r * w * 0.3, y * h + 10 * s, r * w * 0.5, c, 0.6)).flat(),
      sprig(w * 0.42, 70 * s, 1.1, -10), sprig(w * 0.58, h - 60 * s, 1.1, 170),
      frame(w, h, 16 * s, { stroke: F, strokeWidth: 1 * s }, 4 * s),
    ];
  }, 0);

// 21) شعار ملكي — تاج ودرع وأغصان
add('شعار ملكي', { bg: ['#22060c', '#47101d'], card: '#3a0d16', accent: '#e6c06a', accent2: '#fbe7b0', text: '#fbefe6', muted: '#d6aaa2', dark: true }, 'gold', [0.6, 0.14, 0.2],
  ({ w, h, s, F, u }) => {
    const st = { fill: 'none', stroke: F, strokeWidth: 1.4, strokeLinecap: 'round' };
    return [
      ...radialBg(u, w, h, '#5c1726', '#2a070f'),
      ...tile(u, 'fl', 40 * s, [P(`M${20 * s} ${8 * s} C${24 * s} ${14 * s} ${24 * s} ${18 * s} ${20 * s} ${22 * s} C${16 * s} ${18 * s} ${16 * s} ${14 * s} ${20 * s} ${8 * s}Z M${14 * s} ${18 * s} C${10 * s} ${16 * s} ${8 * s} ${20 * s} ${12 * s} ${22 * s} M${26 * s} ${18 * s} C${30 * s} ${16 * s} ${32 * s} ${20 * s} ${28 * s} ${22 * s}`, { fill: 'none', stroke: '#e6c06a', strokeWidth: 0.8, opacity: 0.1 })], w, h),
      frame(w, h, 10 * s, { stroke: F, strokeWidth: 2 * s }), frame(w, h, 15 * s, { stroke: F, strokeWidth: 0.6 * s }),
      g({ transform: tr(w / 2, 26 * s, s) },
        P('M-34 40 L-40 10 L-20 24 L0 0 L20 24 L40 10 L34 40Z', { fill: F }), R(-36, 40, 72, 8, { fill: F }),
        C(-40, 8, 4, { fill: F }), C(0, -2, 5, { fill: F }), C(40, 8, 4, { fill: F }), C(0, 30, 4, { fill: '#7a1a2b' }), C(-20, 34, 3, { fill: '#1d3b7a' }), C(20, 34, 3, { fill: '#1d3b7a' }),
        P('M-44 58 H44 V108 C44 140 0 156 0 156 C0 156 -44 140 -44 108Z', { fill: '#3a0d16', stroke: F, strokeWidth: 2.4 }),
        P('M-36 64 H36 V106 C36 132 0 146 0 146 C0 146 -36 132 -36 106Z', { ...st, strokeWidth: 0.8 }),
        ...rosette(0, 100, 22, 8, { fill: F }, { fill: '#3a0d16', stroke: F, strokeWidth: 1.2 }, 0.4), C(0, 100, 3.5, { fill: F }),
        ...[-1, 1].map((sd) => g({ transform: `scale(${sd} 1)` }, P('M52 150 C90 130 100 90 84 52', st), ...[0, 1, 2, 3, 4].map((i) => leaf(54 + i * 8 - i * i * 0.6, 146 - i * 21, 22, -100 + i * 14, { fill: F }))))),
      g({ transform: tr(w / 2, h - 36 * s, s) }, P('M-60 0 C-30 -12 -10 -12 0 0 C10 -12 30 -12 60 0', st), C(0, 2, 3.5, { fill: F })),
    ];
  }, 1);

// 22) فقاعات الشمبانيا — فقاعات صاعدة وخطوط ديكو
add('فقاعات الشمبانيا', { bg: ['#efe1c6', '#d9bf92'], card: '#f8efdd', accent: '#9a7a3a', accent2: '#d2b16a', text: '#2f2617', muted: '#7d6a4a' }, 'champagne', [0.28, 0.15, 0.22],
  ({ w, h, s, F, u }) => {
    const r = rng(22), b = Array.from({ length: 46 }, () => { const x = r() * w, y = r() * h, rr = (1.5 + r() * r() * 9) * s; return C(x, y, rr, { fill: 'none', stroke: F, strokeWidth: 0.9 * s, opacity: 0.35 + r() * 0.5 }); });
    return [
      ...linearBg(u, w, h, '#fbf5e9', '#f1e2c4'), ...b,
      frame(w, h, 12 * s, { stroke: F, strokeWidth: 1.6 * s }),
      ...[0, 1, 2].map((i) => P(`M${f2(w / 2 - (60 + i * 26) * s)} ${f2((34 + i * 6) * s)} H${f2(w / 2 + (60 + i * 26) * s)}`, { stroke: F, strokeWidth: (1.6 - i * 0.4) * s })),
      g({ transform: tr(w / 2, 24 * s, s) }, P('M-8 0 L0 -8 L8 0 L0 8Z', { fill: F })),
      ...[0, 1, 2].map((i) => P(`M${f2(w / 2 - (60 + i * 26) * s)} ${f2(h - (34 + i * 6) * s)} H${f2(w / 2 + (60 + i * 26) * s)}`, { stroke: F, strokeWidth: (1.6 - i * 0.4) * s })),
    ];
  }, 0);

// 23) زمرد ودمشقي — نقشة دمشقية كاملة
add('زمرد دمشقي', { bg: ['#03241b', '#0b4334'], card: '#073528', accent: '#e3c06a', accent2: '#f8e7b1', text: '#f2ecd9', muted: '#a8c6b6', dark: true }, 'gold', [0.24, 0.17, 0.2],
  ({ w, h, s, F, u }) => {
    const t = 70 * s, k = t / 70;
    const dm = (ox, oy) => g({ transform: `translate(${f2(ox)} ${f2(oy)}) scale(${f2(k)})` },
      P('M35 4 C44 16 50 24 50 35 C50 46 42 52 35 66 C28 52 20 46 20 35 C20 24 26 16 35 4Z', { fill: 'none', stroke: '#e3c06a', strokeWidth: 1 }),
      P('M35 18 C40 26 42 30 42 35 C42 40 38 44 35 50 C32 44 28 40 28 35 C28 30 30 26 35 18Z', { fill: '#e3c06a' }),
      P('M20 35 C10 30 6 22 10 16 C14 22 18 26 22 28 M50 35 C60 30 64 22 60 16 C56 22 52 26 48 28', { fill: 'none', stroke: '#e3c06a', strokeWidth: 1 }));
    return [
      ...radialBg(u, w, h, '#0c4d3c', '#03241b'),
      ...tile(u, 'dm', t, [dm(0, 0), dm(-t / 2, t / 2), dm(t / 2, t / 2)], w, h, 0.16),
      R(22 * s, 22 * s, w - 44 * s, h - 44 * s, { fill: '#073528', opacity: 0.72, rx: 6 * s }),
      frame(w, h, 22 * s, { stroke: F, strokeWidth: 2 * s }, 6 * s), frame(w, h, 28 * s, { stroke: F, strokeWidth: 0.7 * s }, 4 * s),
      ...corners(w, h, 70 * s, 18 * s, [P('M4 40 C4 18 18 4 40 4', { fill: 'none', stroke: F, strokeWidth: 2 }), C(10, 10, 5, { fill: F }), leaf(10, 10, 30, 45, { fill: F })]),
    ];
  }, 0);

// 24) فضة وثلج — بلورات فضية على أزرق جليدي
add('فضة وكريستال', { bg: ['#e6edf4', '#c9d6e4'], card: '#f6f9fc', accent: '#56657a', accent2: '#9aa9bd', text: '#1d2633', muted: '#6a778a' }, 'silver', [0.32, 0.15, 0.24],
  ({ w, h, s, F, u }) => {
    const flake = (x, y, r) => g({ transform: tr(x, y, r * s / 30) }, ...Array.from({ length: 6 }, (_, i) => g({ transform: `rotate(${i * 60})` },
      P('M0 0 V-30 M0 -12 L-7 -19 M0 -12 L7 -19 M0 -22 L-5 -27 M0 -22 L5 -27', { stroke: F, strokeWidth: 1.6, strokeLinecap: 'round' }))), C(0, 0, 3, { fill: F }));
    const r = rng(24), dots = Array.from({ length: 30 }, () => P(starPath(r() * w, r() * h, (2 + r() * 3) * s, 0.8 * s, 4), { fill: '#9aa9bd', opacity: 0.5 }));
    return [
      ...radialBg(u, w, h, '#ffffff', '#e8eff6'), ...dots,
      frame(w, h, 12 * s, { stroke: F, strokeWidth: 1.6 * s }, 14 * s), frame(w, h, 18 * s, { stroke: F, strokeWidth: 0.6 * s }, 10 * s),
      flake(w - 50 * s, 52 * s, 36), flake(w - 100 * s, 30 * s, 16), flake(w - 26 * s, 104 * s, 14),
      flake(50 * s, h - 52 * s, 36), flake(100 * s, h - 30 * s, 16), flake(26 * s, h - 104 * s, 14),
      g({ transform: tr(w / 2, 40 * s, s) }, P(starPath(0, 0, 10, 3, 6), { fill: F })),
    ];
  }, 1);

export const LUX = D.map((d, i) => ({ ...d, id: `lux-${String(i + 1).padStart(2, '0')}` }));
export const isLux = (id) => /^lux-\d\d$/.test(id || '');
export const luxById = (id) => LUX.find((d) => d.id === id);

// يرسم شجرة التصميم — w,h بالبكسل، uid فريد لكل كارت حتى ما تتعارض المعرّفات
export function luxTree(d, w, h, uid) {
  const s = Math.min(w / 400, 1.4);
  const u = `lx${uid}`;
  const stops = FOILS[d.foil];
  const foilDef = n('defs', {}, n('linearGradient', { id: u + 'F', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: f2(w), y2: f2(Math.min(h, w * 1.6)) },
    ...[...stops, ...stops.slice(1), ...stops.slice(1)].map((c, i, a) => n('stop', { offset: f2(i / (a.length - 1)), stopColor: c }))));
  return [foilDef, ...d.draw({ w, h, s, u, F: `url(#${u}F)` })];
}
