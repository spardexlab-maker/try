import { useEffect, useRef } from 'react';
import { Animated, Easing, View, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen, T, GoldButton, GhostButton, Rise, Press } from '../ui/kit';
import { setApiBase, setSession, api, isDemo, DEFAULT_API } from '../lib/api';
import { C, F, goldGrad } from '../ui/theme';
import InviteCard from '../ui/InviteCard';

const ND = Platform.OS !== 'web';
const SAMPLE = { kind: 'wedding', lang: 'ar', header: 'bism', text_id: 'w2', design: 'p0-s6-o0', audience: 'all', fields: { groom: 'علي', bride: 'زهراء' } };

// شاشة البداية: ظرف ذهبي ينفتح ويطلع منه الكارت
export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const flap = useRef(new Animated.Value(0)).current;
  const card = useRef(new Animated.Value(0)).current;
  const seal = useRef(new Animated.Value(1)).current;
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(500),
      Animated.timing(seal, { toValue: 0, duration: 350, useNativeDriver: ND }),
      Animated.timing(flap, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: ND }),
      Animated.spring(card, { toValue: 1, useNativeDriver: ND, bounciness: 6, speed: 4 }),
    ]).start(() => Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      Animated.timing(float, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
    ])).start());
  }, []);
  const envW = Math.min(width - 60, 340, height * 0.4);
  const cardW = envW * 0.62;
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 10 }}>
        <View style={{ width: envW, height: envW * 1.15, alignItems: 'center', justifyContent: 'flex-end' }}>
          <Animated.View style={{ position: 'absolute', bottom: envW * 0.18, zIndex: 2, opacity: card, transform: [{ translateY: Animated.add(card.interpolate({ inputRange: [0, 1], outputRange: [envW * 0.3, -envW * 0.12] }), float.interpolate({ inputRange: [0, 1], outputRange: [0, -8] })) }, { rotate: card.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-3deg'] }) }] }}>
            <View style={{ shadowColor: C.gold, shadowOpacity: 0.35, shadowRadius: 30, elevation: 14, borderRadius: 14 }}><InviteCard inv={SAMPLE} width={cardW} /></View>
          </Animated.View>
          {/* جسم الظرف */}
          <View style={[s.env, { width: envW, height: envW * 0.62, zIndex: 3 }]}>
            <LinearGradient colors={['#1d160a', '#0d0c10']} style={[StyleSheet.absoluteFill, { borderRadius: 18 }]} />
            <View style={[s.pocket, { borderLeftWidth: envW / 2, borderRightWidth: envW / 2, borderTopWidth: envW * 0.3 }]} />
          </View>
          {/* الغطاء */}
          <Animated.View style={{ position: 'absolute', bottom: envW * 0.62 - 2, zIndex: 4, transform: [{ perspective: 800 }, { translateY: envW * 0.15 }, { rotateX: flap.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '0deg'] }) }, { translateY: -envW * 0.15 }], opacity: flap.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }) }}>
            <View style={[s.flap, { borderLeftWidth: envW / 2, borderRightWidth: envW / 2, borderTopWidth: envW * 0.3, borderTopColor: C.gold }]} />
          </Animated.View>
          <Animated.View style={[s.seal, { bottom: envW * 0.62 - 34, zIndex: 5, opacity: seal, transform: [{ scale: seal }] }]}>
            <LinearGradient colors={goldGrad} style={StyleSheet.absoluteFill} />
            <T style={{ fontFamily: F.display, fontSize: 26, color: '#1a1408', lineHeight: 40 }} center>ع</T>
          </Animated.View>
        </View>
        <Rise delay={1500} style={{ alignItems: 'center', marginTop: 10 }}>
          <T v="display" center style={{ color: C.gold2 }}>عزيمة</T>
          <T v="h2" center style={{ marginTop: 2 }}>دعوتك تفتح بحركة… وتعرف منو جاي</T>
          <T v="small" center style={{ marginTop: 8, maxWidth: 300 }}>248 تصميم منها 24 فاخر · مشية وحنة وعرس · رجال ونساء · عداد حضور مباشر</T>
        </Rise>
      </View>
      <Rise delay={1800} style={{ gap: 12, paddingBottom: 34 }}>
        <GoldButton title="سوّي دعوتك" onPress={async () => { if (isDemo()) await setApiBase(DEFAULT_API); router.push('/register'); }} />
        <GhostButton title="عندي حساب" onPress={async () => { if (isDemo()) await setApiBase(DEFAULT_API); router.push('/login'); }} />
        <Press onPress={async () => { await setApiBase('demo'); await setSession(await api('/az/auth/login', { method: 'POST', body: {} })); router.replace('/home'); }} style={{ alignSelf: 'center', paddingVertical: 6 }}>
          <T v="small" center style={{ color: C.gold2 }}>✨ جرّب التطبيق الآن بدون حساب</T>
        </Press>
      </Rise>
    </Screen>
  );
}

const s = StyleSheet.create({
  env: { borderRadius: 18, borderWidth: 1, borderColor: 'rgba(212,175,55,0.35)', overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 30, elevation: 20 },
  pocket: { position: 'absolute', top: 0, left: 0, width: 0, height: 0, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: 'rgba(212,175,55,0.10)' },
  flap: { width: 0, height: 0, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  seal: { position: 'absolute', width: 68, height: 68, borderRadius: 34, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
});
