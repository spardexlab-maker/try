// مكوّنات واجهة «عزيمة» — كلها RTL، بحركات ناعمة واهتزاز خفيف
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { C, F, R, goldGrad } from './theme';

export const haptic = (kind = 'light') => {
  if (Platform.OS === 'web') return;
  if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  else if (kind === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  else Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};
const ND = Platform.OS !== 'web';

// ── نص
const VARIANTS = {
  display: { fontFamily: F.display, fontSize: 40, lineHeight: 58, color: C.text },
  h1: { fontFamily: F.head, fontSize: 28, lineHeight: 40, color: C.text },
  h2: { fontFamily: F.head, fontSize: 20, lineHeight: 30, color: C.text },
  h3: { fontFamily: F.headM, fontSize: 16, lineHeight: 24, color: C.text },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 25, color: C.text },
  small: { fontFamily: F.body, fontSize: 12.5, lineHeight: 19, color: C.muted },
  label: { fontFamily: F.bodyM, fontSize: 13, lineHeight: 20, color: C.muted },
  num: { fontFamily: F.head, fontSize: 30, lineHeight: 38, color: C.text },
};
export function T({ v = 'body', style, center, gold, muted, children, ...p }) {
  return (
    <Text {...p} style={[VARIANTS[v], { textAlign: center ? 'center' : 'right', writingDirection: 'rtl' }, gold && { color: C.gold }, muted && { color: C.muted }, style]}>
      {children}
    </Text>
  );
}

// ── خلفية الشاشة: تدرّج ليلي + هالات ذهبية تتنفس
export function Screen({ children, style, padded = true, glow = true }) {
  const ins = useSafeAreaInsets();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!glow) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 7000, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      Animated.timing(a, { toValue: 0, duration: 7000, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
    ]));
    loop.start(); return () => loop.stop();
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, direction: 'rtl', overflow: 'hidden' }}>
      <LinearGradient colors={[C.bg2, C.bg, C.bg]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      {glow && (
        <>
          <Animated.View pointerEvents="none" style={[s.orb, { top: -120, right: -90, backgroundColor: 'rgba(212,175,55,0.16)', transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, 40] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) }] }]} />
          <Animated.View pointerEvents="none" style={[s.orb, { bottom: -160, left: -120, backgroundColor: 'rgba(183,110,121,0.10)', transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [0, 30] }) }] }]} />
        </>
      )}
      <View style={[{ flex: 1, paddingTop: ins.top, paddingBottom: 0 }, padded && { paddingHorizontal: 20 }, style]}>{children}</View>
    </View>
  );
}

// ── زر يصغر عند الضغط
export function Press({ onPress, style, children, disabled, hapticKind = 'light', scaleTo = 0.96, ...p }) {
  const sc = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(sc, { toValue: v, useNativeDriver: ND, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable disabled={disabled} onPressIn={() => to(scaleTo)} onPressOut={() => to(1)} onPress={(e) => { haptic(hapticKind); onPress?.(e); }} {...p}>
      <Animated.View style={[{ transform: [{ scale: sc }], opacity: disabled ? 0.5 : 1 }, style]}>{children}</Animated.View>
    </Pressable>
  );
}

export function GoldButton({ title, onPress, loading, icon, style, small, disabled }) {
  return (
    <Press onPress={onPress} disabled={disabled || loading} hapticKind="medium" style={[{ borderRadius: R.md, shadowColor: C.gold, shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8 }, style]}>
      <LinearGradient colors={goldGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.btn, small && s.btnSm]}>
        {loading ? <ActivityIndicator color="#1a1408" /> : <>{icon}<Text style={[s.btnText, small && { fontSize: 14 }]}>{title}</Text></>}
      </LinearGradient>
    </Press>
  );
}
export function GhostButton({ title, onPress, icon, style, small, color = C.text, loading }) {
  return (
    <Press onPress={onPress} disabled={loading} style={[s.btn, s.ghost, small && s.btnSm, style]}>
      {loading ? <ActivityIndicator color={C.gold} /> : <>{icon}<Text style={[s.btnText, { color }, small && { fontSize: 14 }]}>{title}</Text></>}
    </Press>
  );
}

export function Card({ children, style, glow, ...p }) {
  return <View {...p} style={[s.card, glow && { borderColor: 'rgba(212,175,55,0.45)', backgroundColor: 'rgba(212,175,55,0.07)' }, style]}>{children}</View>;
}

export function Chip({ label, active, onPress, color = C.gold, style, icon }) {
  return (
    <Press onPress={onPress} style={[s.chip, active && { backgroundColor: color, borderColor: color }, style]}>
      {icon}<Text style={[s.chipText, active && { color: '#16110a' }]}>{label}</Text>
    </Press>
  );
}

export function Field({ label, hint, style, inputStyle, multiline, ...p }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label && <T v="label" style={{ marginBottom: 6 }}>{label}</T>}
      <TextInput placeholderTextColor={C.faint} {...p} multiline={multiline} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={[s.input, multiline && { minHeight: 110, textAlignVertical: 'top', paddingTop: 14 }, focus && { borderColor: 'rgba(212,175,55,0.7)', backgroundColor: 'rgba(212,175,55,0.06)' }, { textAlign: p.textAlign || 'right' }, inputStyle]} />
      {hint && <T v="small" style={{ marginTop: 4 }}>{hint}</T>}
    </View>
  );
}

// ── رقم يعدّ بحركة
export function CountUp({ value = 0, style, suffix = '' }) {
  const a = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = a.addListener(({ value: v }) => setShown(Math.round(v)));
    Animated.timing(a, { toValue: Number(value) || 0, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => a.removeListener(id);
  }, [value]);
  return <Text style={[VARIANTS.num, { textAlign: 'right' }, style]}>{shown.toLocaleString('en-US')}{suffix}</Text>;
}

// ── ظهور تدريجي (fade + slide)
export function Rise({ delay = 0, children, style, distance = 18 }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 650, delay, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }, []);
  return <Animated.View style={[style, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] }]}>{children}</Animated.View>;
}

// ── لوحة سفلية
export function Sheet({ open, onClose, title, children }) {
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={!!open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} />
      <View style={[s.sheet, { paddingBottom: ins.bottom + 20, direction: 'rtl' }]}>
        <View style={s.grab} />
        {title && <T v="h2" style={{ marginBottom: 16 }}>{title}</T>}
        {children}
      </View>
    </Modal>
  );
}

// ── تنبيهات أعلى الشاشة
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null);
  const a = useRef(new Animated.Value(0)).current;
  const ins = useSafeAreaInsets();
  const show = useCallback((text, type = 'ok') => {
    setMsg({ text, type }); haptic(type === 'ok' ? 'success' : 'error');
    a.setValue(0);
    Animated.sequence([
      Animated.spring(a, { toValue: 1, useNativeDriver: ND, bounciness: 8 }),
      Animated.delay(2600),
      Animated.timing(a, { toValue: 0, duration: 250, useNativeDriver: ND }),
    ]).start(() => setMsg(null));
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <Animated.View pointerEvents="none" style={[s.toast, { top: ins.top + 10, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) }] }, msg.type !== 'ok' && { borderColor: 'rgba(242,145,159,0.5)' }]}>
          <Text style={[s.toastText]}>{msg.type === 'ok' ? '✓  ' : '!  '}{msg.text}</Text>
        </Animated.View>
      )}
    </ToastCtx.Provider>
  );
}

export function Divider({ style }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginVertical: 14 }, style]}>
      <View style={{ height: 1, width: 60, backgroundColor: 'rgba(212,175,55,0.5)' }} />
      <View style={{ width: 8, height: 8, backgroundColor: C.gold, transform: [{ rotate: '45deg' }] }} />
      <View style={{ height: 1, width: 60, backgroundColor: 'rgba(212,175,55,0.5)' }} />
    </View>
  );
}

const s = StyleSheet.create({
  orb: { position: 'absolute', width: 380, height: 380, borderRadius: 190 },
  btn: { height: 56, borderRadius: R.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 22 },
  btnSm: { height: 44, paddingHorizontal: 16, borderRadius: 14 },
  btnText: { fontFamily: F.head, fontSize: 16, color: '#1a1408' },
  ghost: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: R.lg, padding: 18 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  chipText: { fontFamily: F.bodyM, fontSize: 13, color: C.text },
  input: { height: 54, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: 'rgba(255,255,255,0.04)', paddingHorizontal: 16, color: C.text, fontFamily: F.body, fontSize: 16, writingDirection: 'rtl' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: '#14120f', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 22, borderTopWidth: 1, borderColor: 'rgba(212,175,55,0.25)', maxHeight: '88%' },
  grab: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)', marginBottom: 16 },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: '#1c1912', borderWidth: 1, borderColor: 'rgba(212,175,55,0.45)', borderRadius: 18, paddingHorizontal: 18, paddingVertical: 12, maxWidth: '90%', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 20, elevation: 12 },
  toastText: { fontFamily: F.bodyM, color: C.text, fontSize: 14, textAlign: 'center' },
});
