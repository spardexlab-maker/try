import { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Animated, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Feather } from '@expo/vector-icons';
import { Screen, T, Card, Press, Rise, GoldButton, haptic, useToast } from '../ui/kit';
import { C, F } from '../ui/theme';
import { api } from '../lib/api';
import { iqd } from '../lib/format';

const METHODS = {
  zaincash: { name: 'زين كاش', sub: 'من محفظة زين كاش', icon: 'smartphone', color: '#e14fd0' },
  fib: { name: 'المصرف العراقي الأول FIB', sub: 'من تطبيق FIB', icon: 'credit-card', color: '#38bdf8' },
  mock: { name: 'دفع تجريبي', sub: 'للتجربة — بدون فلوس حقيقية', icon: 'zap', color: C.gold },
};

export default function Pay() {
  const { id, title, price } = useLocalSearchParams();
  const [gws, setGws] = useState(null);
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState(false);
  const pop = useRef(new Animated.Value(0)).current;
  const toast = useToast();
  useEffect(() => { api('/az/meta').then((m) => setGws(m.gateways)).catch(() => setGws([])); }, []);

  const pay = async (method) => {
    setBusy(method);
    try {
      const r = await api(`/az/packages/${id}/checkout`, { method: 'POST', body: { method } });
      if (!r.demo) await WebBrowser.openBrowserAsync(r.redirectUrl, { toolbarColor: '#08080c', controlsColor: C.gold });
      // بعد ما يرجع من المتصفح نتأكد من حالة الدفع
      for (let i = 0; i < 8; i++) {
        const st = await api(`/az/pay/${r.paymentId}`);
        if (st.status === 'success') { setDone(true); haptic('success'); Animated.spring(pop, { toValue: 1, useNativeDriver: Platform.OS !== 'web', bounciness: 14 }).start(); return; }
        if (st.status === 'failed') { toast('ما اكتمل الدفع', 'err'); return; }
        await new Promise((ok) => setTimeout(ok, 1500));
      }
      toast('بانتظار تأكيد الدفع — تگدر ترجع بعدين', 'err');
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(''); }
  };

  if (done) return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={{ transform: [{ scale: pop }] }}><View style={s.okCircle}><Feather name="check" size={56} color="#1a1408" /></View></Animated.View>
        <T v="display" center style={{ color: C.gold2, marginTop: 20 }}>تفعّلت!</T>
        <T v="body" center muted>دعوتك صارت مميزة — دز الرابط للضيوف 💌</T>
      </View>
      <GoldButton title="رجوع لدعواتي" onPress={() => router.replace('/home')} style={{ marginBottom: 34 }} />
    </Screen>
  );

  return (
    <Screen>
      <Press onPress={() => router.back()} style={{ alignSelf: 'flex-start', marginTop: 12 }}><Feather name="arrow-right" size={24} color={C.text} /></Press>
      <Rise style={{ marginTop: 20 }}>
        <T v="small">تفعيل</T>
        <T v="h1">{title}</T>
        <T v="display" style={{ color: C.gold2, marginTop: 6 }}>{iqd(price)}</T>
        <T v="small">دفعة وحدة — بدون اشتراك</T>
      </Rise>
      <Rise delay={100} style={{ marginTop: 26, gap: 12 }}>
        {!gws && <ActivityIndicator color={C.gold} />}
        {gws?.length === 0 && <Card><T center muted>الدفع الإلكتروني غير متاح حالياً</T></Card>}
        {gws?.map((g) => METHODS[g] && (
          <Press key={g} onPress={() => pay(g)} disabled={!!busy}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={[s.mIcon, { backgroundColor: METHODS[g].color + '22' }]}><Feather name={METHODS[g].icon} size={22} color={METHODS[g].color} /></View>
              <View style={{ flex: 1 }}><T v="h3">{METHODS[g].name}</T><T v="small">{METHODS[g].sub}</T></View>
              {busy === g ? <ActivityIndicator color={C.gold} /> : <Feather name="chevron-left" size={20} color={C.muted} />}
            </Card>
          </Press>
        ))}
      </Rise>
      <Rise delay={200} style={{ marginTop: 24 }}>
        <Card style={{ gap: 8 }}>
          {['كل الـ 248 تصميم', 'موسيقى أو زفّتك الخاصة', 'صور العرسان', 'تأكيد حضور بلا حدود', 'بدون شعار عزيمة'].map((x) => (
            <View key={x} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Feather name="check" size={16} color={C.gold} /><T>{x}</T></View>
          ))}
        </Card>
      </Rise>
    </Screen>
  );
}
const s = StyleSheet.create({
  mIcon: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  okCircle: { width: 120, height: 120, borderRadius: 60, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', shadowColor: C.gold, shadowOpacity: 0.6, shadowRadius: 30, elevation: 16 },
});
