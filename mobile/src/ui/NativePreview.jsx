// معاينة أصلية (بدون إنترنت) لوضع التجربة: ظرف ينفتح ويطلع الكارت
import { useRef, useState } from 'react';
import { Animated, Easing, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { T, Press, haptic } from './kit';
import { F } from './theme';
import InviteCard from './InviteCard';
import { designById } from '../shared/designs';
import { KINDS, dateParts, timeLabel } from '../shared/texts';

const ND = Platform.OS !== 'web';

export default function NativePreview({ inv }) {
  const { width } = useWindowDimensions();
  const p = designById(inv.design).palette;
  const [open, setOpen] = useState(false);
  const flap = useRef(new Animated.Value(0)).current;
  const card = useRef(new Animated.Value(0)).current;
  const envW = Math.min(width - 60, 340);
  const f = inv.fields || {};
  const dp = dateParts(f.date);
  const initials = KINDS[inv.kind]?.couple ? [f.groom?.trim()[0], f.bride?.trim()[0]].filter(Boolean).join(' ') : (f.business || f.name || '❤')[0];
  const go = () => {
    haptic('medium');
    Animated.sequence([
      Animated.timing(flap, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: ND }),
      Animated.timing(card, { toValue: 1, duration: 750, easing: Easing.out(Easing.back(1.2)), useNativeDriver: ND }),
    ]).start(() => setOpen(true));
  };
  return (
    <LinearGradient colors={p.bg} style={{ flex: 1 }}>
      {!open ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={{ position: 'absolute', opacity: card, transform: [{ scale: card.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }, { translateY: card.interpolate({ inputRange: [0, 1], outputRange: [120, 0] }) }] }}>
            <InviteCard inv={inv} width={Math.min(width - 40, 420)} />
          </Animated.View>
          <Animated.View style={{ opacity: card.interpolate({ inputRange: [0, 0.4], outputRange: [1, 0] }) }}>
            <View style={[s.env, { width: envW, height: envW * 0.68, backgroundColor: p.card, borderColor: p.accent + '55' }]}>
              <Animated.View style={{ position: 'absolute', top: 0, transform: [{ perspective: 600 }, { rotateX: flap.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
                <View style={{ width: 0, height: 0, borderLeftWidth: envW / 2, borderRightWidth: envW / 2, borderTopWidth: envW * 0.38, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: p.accent }} />
              </Animated.View>
              <Press onPress={go} style={[s.seal, { backgroundColor: p.accent }]} hapticKind="medium">
                <T center style={{ fontFamily: F.display, fontSize: 24, lineHeight: 38, color: p.dark ? p.card : '#fff' }}>{initials}</T>
              </Press>
            </View>
            <T center style={{ marginTop: 26, fontFamily: F.messiri, color: p.text, fontSize: 16 }}>اضغط على الختم لفتح الدعوة</T>
          </Animated.View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ alignItems: 'center', paddingTop: 70, paddingBottom: 60, paddingHorizontal: 20 }}>
          <InviteCard inv={inv} width={Math.min(width - 40, 420)} />
          {(dp || f.venue) && (
            <View style={[s.info, { backgroundColor: p.card, borderColor: p.accent + '44' }]}>
              {dp && <T center style={{ fontFamily: F.head, fontSize: 18, color: p.accent }}>{dp.day} {dp.num} {dp.month} {dp.year}</T>}
              {!!f.time && <T center style={{ color: p.muted }}>الساعة {timeLabel(f.time)}</T>}
              {!!f.venue && <T center style={{ fontFamily: F.bodyB, color: p.text, marginTop: 8 }}>{f.venue}</T>}
              {!!f.address && <T center style={{ color: p.muted }}>{f.address}</T>}
            </View>
          )}
          <T center style={{ color: p.muted, marginTop: 16, fontSize: 12 }}>معاينة — بالنسخة الحقيقية تشتغل الموسيقى والعد التنازلي والخريطة وتأكيد الحضور</T>
        </ScrollView>
      )}
    </LinearGradient>
  );
}
const s = StyleSheet.create({
  env: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  seal: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)', marginTop: 20 },
  info: { marginTop: 18, borderRadius: 20, borderWidth: 1, padding: 16, width: '100%', maxWidth: 420 },
});
