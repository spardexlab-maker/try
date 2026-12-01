// كارت الدعوة المصغّر — رسم أصلي (native) لكل التصاميم الـ 224
import { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Ellipse, G, Defs, Pattern, Rect, RadialGradient, Stop, Line } from 'react-native-svg';
import { designById } from '../shared/designs';
import { KINDS, headerText, invitationText, headline } from '../shared/texts';
import { F } from './theme';
import { nameFont } from '../shared/fonts';
import LuxArt from './LuxArt';

const STYLE_FONT = [F.display, F.amiri, F.messiri, F.kufi, F.headM, F.amiri, F.display, F.messiri];
const fontFor = (si, lang) => (lang === 'en' ? 'serif' : lang === 'ku' ? F.body : STYLE_FONT[si] || F.amiri);

function Corner({ c, rot, pos, size }) {
  return (
    <View style={[{ position: 'absolute', width: size, height: size, transform: [{ rotate: `${rot}deg` }] }, pos]}>
      <Svg viewBox="0 0 100 100" width="100%" height="100%" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round">
        <Path d="M96 4 C70 4 58 14 58 30 C58 42 70 46 76 38 C82 30 74 22 67 27 C62 31 64 38 70 38" />
        <Path d="M96 4 C96 30 86 42 70 42 C58 42 52 52 52 62 C52 72 62 74 66 68" />
        <Path d="M96 4 L96 60 M40 4 L96 4" strokeWidth={1} />
        <Circle cx="88" cy="12" r="3" fill={c} />
      </Svg>
    </View>
  );
}
function Flower({ c, c2, x, y, s = 1 }) {
  return (
    <G x={x} y={y} scale={s}>
      {[0, 72, 144, 216, 288].map((r) => <G key={r} rotation={r}><Ellipse cx="0" cy="-11" rx="7" ry="12" fill={c2} opacity={0.8} /></G>)}
      <Circle r="5" fill={c} />
      <G rotation={-50} origin="18,10"><Ellipse cx="18" cy="10" rx="5" ry="12" fill={c} opacity={0.35} /></G>
      <G rotation={50} origin="-18,12"><Ellipse cx="-18" cy="12" rx="5" ry="12" fill={c} opacity={0.35} /></G>
    </G>
  );
}

export function Ornament({ si, p, w, h }) {
  const c = p.accent, c2 = p.accent2;
  const corner = w * 0.26;
  switch (si) {
    case 0:
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={[st.abs, { top: 8, left: 8, right: 8, bottom: 8, borderWidth: 1, borderColor: c + '99', borderRadius: 14 }]} />
          <View style={[st.abs, { top: 12, left: 12, right: 12, bottom: 12, borderWidth: 1, borderColor: c + '44', borderRadius: 11 }]} />
          <Corner c={c} rot={0} pos={{ top: 2, right: 2 }} size={corner} />
          <Corner c={c} rot={-90} pos={{ top: 2, left: 2 }} size={corner} />
          <Corner c={c} rot={90} pos={{ bottom: 2, right: 2 }} size={corner} />
          <Corner c={c} rot={180} pos={{ bottom: 2, left: 2 }} size={corner} />
        </View>
      );
    case 1: {
      const ah = w * 0.6;
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={w} height={ah} viewBox="0 0 400 240" style={{ position: 'absolute', top: 4 }} fill="none" stroke={c}>
            <Path strokeWidth={3} d="M24 241 V200 Q24 92 200 18 Q376 92 376 200 V241" />
            <Path strokeWidth={1.5} opacity={0.6} d="M40 241 V206 Q40 106 200 38 Q360 106 360 206 V241" />
            <Path strokeWidth={2} d="M192 18 L200 4 L208 18" />
          </Svg>
          <View style={[st.abs, { top: 4 + ah - 1, bottom: 8, left: w * 0.06, right: w * 0.06, borderLeftWidth: 1.6, borderRightWidth: 1.6, borderBottomWidth: 1.6, borderColor: c }]} />
          <View style={[st.abs, { top: 4 + ah - 1, bottom: 8, left: w * 0.1, right: w * 0.1, borderLeftWidth: 1, borderRightWidth: 1, borderColor: c + '99' }]} />
        </View>
      );
    }
    case 2:
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg viewBox="0 0 160 160" width={w * 0.42} height={w * 0.42} style={{ position: 'absolute', top: 0, right: 0 }}>
            <Flower c={c} c2={c2} x={125} y={30} s={1.5} /><Flower c={c} c2={c2} x={78} y={14} s={0.85} /><Flower c={c} c2={c2} x={148} y={82} s={0.75} />
          </Svg>
          <Svg viewBox="0 0 160 160" width={w * 0.42} height={w * 0.42} style={{ position: 'absolute', bottom: 0, left: 0 }}>
            <Flower c={c} c2={c2} x={35} y={130} s={1.5} /><Flower c={c} c2={c2} x={82} y={146} s={0.85} /><Flower c={c} c2={c2} x={12} y={78} s={0.75} />
          </Svg>
        </View>
      );
    case 3:
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
            <Defs>
              <Pattern id={`g${c.slice(1)}`} width="34" height="34" patternUnits="userSpaceOnUse">
                <G fill="none" stroke={c} strokeWidth={0.8} opacity={0.25}>
                  <Rect x="8" y="8" width="18" height="18" />
                  <G rotation={45} origin="17,17"><Rect x="8" y="8" width="18" height="18" /></G>
                  <Circle cx="17" cy="17" r="3" />
                </G>
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#g${c.slice(1)})`} />
          </Svg>
          <View style={[st.abs, { top: 10, left: 10, right: 10, bottom: 10, borderWidth: 1.4, borderColor: c, borderRadius: 10 }]} />
        </View>
      );
    case 4:
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={[st.abs, { top: 22, left: 24, right: 24, height: 1, backgroundColor: c }]} />
          <View style={[st.abs, { bottom: 22, left: 24, right: 24, height: 1, backgroundColor: c }]} />
          <View style={[st.abs, { top: 18, alignSelf: 'center', left: w / 2 - 4, width: 9, height: 9, backgroundColor: c, transform: [{ rotate: '45deg' }] }]} />
          <View style={[st.abs, { bottom: 18, left: w / 2 - 4, width: 9, height: 9, backgroundColor: c, transform: [{ rotate: '45deg' }] }]} />
        </View>
      );
    case 5:
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={w} height={h} viewBox={`0 0 400 ${(400 * h) / w}`} preserveAspectRatio="none">
            <Defs>
              <Pattern id={`l${c.slice(1)}`} width="16" height="16" patternUnits="userSpaceOnUse">
                <Path d="M8 0 L16 8 L8 16 L0 8 Z" fill="none" stroke={c} strokeWidth={1} opacity={0.6} />
              </Pattern>
            </Defs>
            {[8, 346].map((x) => (
              <G key={x}>
                <Rect x={x} y={56} width={46} height={(400 * h) / w - 112} fill={`url(#l${c.slice(1)})`} stroke={c} strokeWidth={1.5} />
                <Path d={`M${x - 4} 56 L${x + 23} 28 L${x + 50} 56 Z`} fill={c} opacity={0.85} />
                <Rect x={x - 4} y={(400 * h) / w - 56} width={54} height={8} fill={c} opacity={0.85} />
              </G>
            ))}
          </Svg>
        </View>
      );
    case 6:
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={[st.abs, { top: 5, left: 5, right: 5, bottom: 5, borderWidth: 2.5, borderColor: c, borderRadius: 16 }]} />
          <View style={[st.abs, { top: 11, left: 11, right: 11, bottom: 11, borderWidth: 1, borderColor: c + '88', borderRadius: 12 }]} />
          <Svg viewBox="0 0 120 70" width={w * 0.38} height={w * 0.38 * 0.58} style={{ position: 'absolute', top: 0, left: w * 0.31 }} fill="none" stroke={c}>
            {Array.from({ length: 24 }, (_, i) => <Line key={i} x1="60" y1="40" x2={60 + 30 * Math.cos((i * Math.PI) / 12)} y2={40 + 30 * Math.sin((i * Math.PI) / 12)} strokeWidth={0.7} opacity={0.6} />)}
            <Circle cx="60" cy="40" r="16" fill={p.card} strokeWidth={1.5} />
            <Circle cx="60" cy="40" r="11" strokeWidth={0.8} />
            <Path d="M60 31 L63 40 L60 49 L57 40 Z" fill={c} />
          </Svg>
        </View>
      );
    default:
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={w} height={h}>
            <Defs>
              {[c, c2].map((col, i) => (
                <RadialGradient key={i} id={`wc${i}${col.slice(1)}`} cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={col} stopOpacity={0.55} /><Stop offset="1" stopColor={col} stopOpacity={0} />
                </RadialGradient>
              ))}
            </Defs>
            <Circle cx={w * 0.08} cy={h * 0.06} r={w * 0.45} fill={`url(#wc1${c2.slice(1)})`} />
            <Circle cx={w * 0.85} cy={h * 0.02} r={w * 0.3} fill={`url(#wc0${c.slice(1)})`} />
            <Circle cx={w * 0.95} cy={h * 0.95} r={w * 0.45} fill={`url(#wc1${c2.slice(1)})`} />
            <Circle cx={w * 0.05} cy={h * 0.98} r={w * 0.3} fill={`url(#wc0${c.slice(1)})`} />
          </Svg>
        </View>
      );
  }
}

function InviteCard({ inv, width = 160, showText = true }) {
  const d = designById(inv.design);
  const p = d.palette;
  const k = width / 300;
  const h = width * 1.5;
  const lang = inv.lang || 'ar';
  const font = fontFor(d.si, lang);
  const head = headline(inv) || 'الأسماء';
  const nf = nameFont(inv.fields?.font);
  const body = showText ? invitationText(inv) : '';
  const padX = d.lux ? width * d.lux.pad[1] : d.si === 5 ? width * 0.2 : d.si === 1 ? width * 0.15 : width * 0.12;
  const padTop = d.lux ? width * d.lux.pad[0] : d.si === 1 ? width * 0.32 : d.si === 6 ? width * 0.26 : width * 0.16;
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  return (
    <View style={{ width, height: h, backgroundColor: p.card, borderRadius: 14 * k + 4, overflow: 'hidden' }}>
      {d.lux ? <LuxArt design={d} w={width} h={h} /> : <Ornament si={d.si} p={p} w={width} h={h} />}
      <View style={{ paddingTop: padTop, paddingHorizontal: padX, alignItems: 'center', direction: dir }}>
        {inv.audience && inv.audience !== 'all' && (
          <Text style={{ fontFamily: F.bodyM, fontSize: 10 * k + 2, color: p.accent, backgroundColor: p.accent + '22', paddingHorizontal: 8 * k + 2, borderRadius: 20, overflow: 'hidden', marginBottom: 4 }}>
            {inv.audience === 'men' ? 'دعوة الرجال' : 'دعوة النساء'}
          </Text>
        )}
        {!!inv.header && <Text numberOfLines={2} style={{ fontFamily: F.amiri, fontSize: 11 * k + 2, lineHeight: 18 * k + 4, color: p.muted, textAlign: 'center' }}>{headerText(lang, inv.header)}</Text>}
        <Text style={{ fontFamily: F.body, fontSize: 9 * k + 2, color: p.muted, marginTop: 4, letterSpacing: 1 }}>{KINDS[inv.kind]?.icon} {KINDS[inv.kind]?.[lang]}</Text>
        <Text numberOfLines={2} adjustsFontSizeToFit style={{ fontFamily: nf ? nf.rn : lang === 'en' ? 'serif' : d.si === 4 ? F.head : F.display, fontSize: (34 * k + 4) * (nf?.k || 1), lineHeight: (34 * k + 4) * (nf?.k || 1) * (nf?.lh || 1.4), color: p.accent, textAlign: 'center', marginTop: 6 * k }}>{head}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 * k, marginVertical: 8 * k }}>
          <View style={{ height: 1, width: 40 * k, backgroundColor: p.accent }} />
          <View style={{ width: 7 * k + 1, height: 7 * k + 1, backgroundColor: p.accent, transform: [{ rotate: '45deg' }] }} />
          <View style={{ height: 1, width: 40 * k, backgroundColor: p.accent }} />
        </View>
        {showText && <Text numberOfLines={7} style={{ fontFamily: font, fontSize: 14 * k + 2, lineHeight: 26 * k + 4, color: p.text, textAlign: 'center', writingDirection: dir }}>{body}</Text>}
      </View>
    </View>
  );
}
export default memo(InviteCard, (a, b) => a.width === b.width && a.inv.design === b.inv.design && JSON.stringify(a.inv) === JSON.stringify(b.inv));

const st = StyleSheet.create({ abs: { position: 'absolute' } });
