// نظام تصاميم «عزيمة»: 14 لون × 8 أنماط زخرفة × 2 فتحة متحركة = 224 تصميم
// + المجموعة الفاخرة: 24 تصميم مرسوم يدوياً (lux.js)
// المجاني: أول 4 ألوان × أول 3 أنماط × الفتحتين = 24 (نفس القاعدة بالخادم)

export const PALETTES = [
  { name: 'ذهبي ملكي', bg: ['#0b0b0f', '#1d160a'], card: '#121016', accent: '#d4af37', accent2: '#f3d98b', text: '#f6eedc', muted: '#b9ab8a', dark: true },
  { name: 'عاجي وذهبي', bg: ['#f8f3e8', '#ecdfc3'], card: '#fffdf7', accent: '#b08d3c', accent2: '#d8bd7a', text: '#3a2e1a', muted: '#7d6c4f' },
  { name: 'وردي ناعم', bg: ['#fbeef0', '#f0d2d8'], card: '#fff8f9', accent: '#b76e79', accent2: '#e7b3bb', text: '#4a2a30', muted: '#8f6870' },
  { name: 'زمردي', bg: ['#052a21', '#0e4335'], card: '#0a3329', accent: '#d9b65c', accent2: '#f0dc9e', text: '#f1ead6', muted: '#a9c2b3', dark: true },
  { name: 'كحلي فضي', bg: ['#0b1730', '#16305a'], card: '#0f2142', accent: '#c9d3e3', accent2: '#ffffff', text: '#eef2f8', muted: '#9fb0cc', dark: true },
  { name: 'خمري', bg: ['#33080f', '#5c1426'], card: '#45101d', accent: '#e2b866', accent2: '#f6dca4', text: '#fbe9e3', muted: '#d3a5a5', dark: true },
  { name: 'مريمية', bg: ['#eef2ea', '#d8e3cf'], card: '#fbfdf9', accent: '#5f8651', accent2: '#a9c69b', text: '#2f3a2a', muted: '#6c7d64' },
  { name: 'لافندر', bg: ['#f3effb', '#ddd3f3'], card: '#fdfbff', accent: '#7d66b8', accent2: '#bfb0e6', text: '#322a48', muted: '#76699a' },
  { name: 'فيروزي كاشي', bg: ['#e7f6f8', '#c6e7ec'], card: '#fbffff', accent: '#127a8a', accent2: '#5cc3d3', text: '#0f3a42', muted: '#4c7c84' },
  { name: 'رملي', bg: ['#f6ecdd', '#e6d1b2'], card: '#fffaf2', accent: '#a8693a', accent2: '#d9a676', text: '#4a3020', muted: '#8a6a50' },
  { name: 'أبيض بسيط', bg: ['#ffffff', '#efefef'], card: '#ffffff', accent: '#1f1f1f', accent2: '#9a9a9a', text: '#141414', muted: '#6b6b6b' },
  { name: 'بنفسجي ليلي', bg: ['#140d28', '#2b1b52'], card: '#1d1438', accent: '#e7c6ff', accent2: '#ffffff', text: '#f3ecff', muted: '#b6a5d6', dark: true },
  { name: 'مرجاني', bg: ['#fff1ea', '#ffd3c2'], card: '#fffaf7', accent: '#d8603f', accent2: '#f5a98f', text: '#4b241a', muted: '#9a6556' },
  { name: 'زيتوني تراثي', bg: ['#25281a', '#3f4429'], card: '#2e3220', accent: '#d8c48a', accent2: '#f1e6bf', text: '#f3efdc', muted: '#bdb894', dark: true },
];

export const STYLES = [
  { name: 'كلاسيك', font: '"Aref Ruqaa", "Amiri", serif' },
  { name: 'قنطرة', font: '"Amiri", serif' },
  { name: 'ورود', font: '"El Messiri", "Amiri", serif' },
  { name: 'زخرفة إسلامية', font: '"Reem Kufi", "Amiri", serif' },
  { name: 'عصري', font: '"Readex Pro", "IBM Plex Sans Arabic", sans-serif' },
  { name: 'شناشيل بغدادية', font: '"Amiri", serif' },
  { name: 'فخم', font: '"Aref Ruqaa", "Amiri", serif' },
  { name: 'ألوان مائية', font: '"El Messiri", "Amiri", serif' },
];

export const OPENINGS = ['ظرف', 'بوابة'];

export const DESIGNS = [];
PALETTES.forEach((p, pi) => STYLES.forEach((s, si) => OPENINGS.forEach((o, oi) => {
  DESIGNS.push({ id: `p${pi}-s${si}-o${oi}`, p: pi, s: si, o: oi, name: `${p.name} · ${s.name}`, opening: o, free: pi < 4 && si < 3 });
})));

import { LUX, luxById } from './lux';
export { LUX };

// التصاميم الفاخرة (24) — مدفوعة دائماً
export function designById(id) {
  const lx = luxById(id);
  if (lx) return { id, palette: { ...lx.palette, name: 'فاخر' }, style: { name: lx.name, font: '"Amiri", serif' }, si: -1, pi: -1, opening: lx.opening, free: false, lux: lx };
  const m = /^p(\d+)-s(\d+)-o(\d+)$/.exec(id || '') || [0, 0, 0, 0];
  const p = PALETTES[+m[1]] || PALETTES[0];
  const s = STYLES[+m[2]] || STYLES[0];
  return { id, palette: p, style: s, si: +m[2], pi: +m[1], opening: +m[3] || 0, free: +m[1] < 4 && +m[2] < 3 };
}

export const fontFor = (design, lang) =>
  lang === 'en' ? '"Playfair Display", serif' : lang === 'ku' ? '"Noto Naskh Arabic", "Amiri", serif' : design.style.font;
