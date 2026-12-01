// الموسيقى: تسجيلات حقيقية (ملكية عامة / CC0 / CC BY-SA — المصادر بـ public/music/CREDITS.md)
// + نغمات مولّدة بالمتصفح + ملف صوتي يرفعه المستخدم
import { TRACKS } from './tracks';
export { TRACKS };
export const MUSIC = [
  ['', 'بدون موسيقى'],
  ...TRACKS.map(([k, t]) => [k, t]),
  ['oud', 'عود مولّد 🪕'],
  ['qanun', 'قانون مولّد 🎶'],
  ['zaffa', 'دفوف مولّدة 🥁'],
  ['piano', 'بيانو مولّد 🎹'],
];
export const trackUrl = (k) => (TRACKS.some(([x]) => x === k) ? `/music/${k.slice(2)}.mp3` : null);

// مقام حجاز على ري: D Eb F# G A Bb C D
const HIJAZ = [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 261.63, 293.66, 311.13, 369.99, 392.0, 440.0];

function pluck(ctx, out, freq, t, dur = 1.6, gain = 0.25) {
  // Karplus-Strong: صوت وتر مقروص (قريب من العود/القانون)
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const period = Math.max(2, Math.floor(sr / freq));
  const ring = new Float32Array(period).map(() => Math.random() * 2 - 1);
  for (let i = 0; i < len; i++) {
    const idx = i % period;
    const next = (idx + 1) % period;
    const v = ring[idx];
    ring[idx] = 0.996 * 0.5 * (ring[idx] + ring[next]);
    d[i] = v;
  }
  const src = ctx.createBufferSource(); src.buffer = buf;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(g); g.connect(out); src.start(t);
}
function tone(ctx, out, freq, t, dur, type = 'sine', gain = 0.12) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function drum(ctx, out, t, low) {
  if (low) { // دُم
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
    g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.4);
  } else { // تَك + خشخشة دف
    const len = Math.floor(ctx.sampleRate * 0.12);
    const b = ctx.createBuffer(1, len, ctx.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const s = ctx.createBufferSource(); s.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
    const g = ctx.createGain(); g.gain.value = 0.35;
    s.connect(f); f.connect(g); g.connect(out); s.start(t);
  }
}

// كل نمط = دالة تجدول «بار» واحد وترجع طوله بالثواني
const PATTERNS = {
  oud(ctx, out, t, bar) {
    const phrase = [[4, 0.5], [5, 0.25], [4, 0.25], [2, 0.5], [3, 0.5], [2, 0.5], [1, 0.25], [0, 0.75]];
    const shift = bar % 2 ? 0 : 7;
    let x = t;
    for (const [n, d] of phrase) { pluck(ctx, out, HIJAZ[(n + shift) % HIJAZ.length], x, 1.8, 0.28); x += d * 0.9; }
    pluck(ctx, out, HIJAZ[0] / 2, t, 2.5, 0.2);
    return 3.6;
  },
  qanun(ctx, out, t, bar) {
    const base = [0, 2, 4, 7, 4, 2][bar % 6];
    for (let i = 0; i < 12; i++) pluck(ctx, out, HIJAZ[(base + [0, 2, 4, 2][i % 4] + (i > 7 ? 1 : 0)) % HIJAZ.length] * 2, t + i * 0.16, 1.2, 0.18);
    return 1.92;
  },
  zaffa(ctx, out, t) {
    const step = 0.2; // مقسوم: دم تك - تك دم - تك -
    [[0, 1], [1, 0], [3, 0], [4, 1], [6, 0]].forEach(([s, low]) => drum(ctx, out, t + s * step, low));
    [0, 2, 4, 6].forEach((s) => drum(ctx, out, t + s * step + step / 2, false));
    return 8 * step;
  },
  piano(ctx, out, t, bar) {
    const chords = [[261.63, 329.63, 392.0], [196.0, 246.94, 293.66], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63]];
    const c = chords[bar % 4];
    c.forEach((f, i) => tone(ctx, out, f, t + i * 0.12, 2.6, 'triangle', 0.07));
    tone(ctx, out, c[0] / 2, t, 3, 'sine', 0.08);
    tone(ctx, out, c[2] * 2, t + 1.2, 1.2, 'sine', 0.04);
    return 2.4;
  },
};

// يرجع كائن تحكم { stop }
export function playMusic(music) {
  if (!music) return { stop() {} };
  if (trackUrl(music)) music = trackUrl(music);
  if (music.startsWith('/music/') || music.startsWith('/uploads/') || /^https?:\/\//.test(music)) {
    const a = new Audio(music); a.loop = true; a.volume = 0.6;
    a.play().catch(() => {});
    return { stop() { a.pause(); } };
  }
  const pattern = PATTERNS[music];
  if (!pattern) return { stop() {} };
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
  let next = ctx.currentTime + 0.1, bar = 0, stopped = false;
  const tick = () => {
    if (stopped) return;
    while (next < ctx.currentTime + 1.5) next += pattern(ctx, master, next, bar++);
  };
  tick();
  const iv = setInterval(tick, 400);
  return { stop() { stopped = true; clearInterval(iv); master.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(() => ctx.close(), 800); } };
}
