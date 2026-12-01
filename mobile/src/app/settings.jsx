import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, T, Card, Field, Press, Rise, GoldButton, GhostButton, useToast } from '../ui/kit';
import { C } from '../ui/theme';
import { apiBase, setApiBase, setSession, getSession, api, isDemo } from '../lib/api';
import { resetDemo } from '../lib/mock';

export default function Settings() {
  const [url, setUrl] = useState(apiBase());
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const user = getSession()?.user;
  const save = async () => {
    setBusy(true);
    try { await setApiBase(url.trim()); const m = await api('/az/meta'); toast(`متصل ✓ (${m.db === 'pg' || m.db === 'supabase' ? 'Supabase' : 'محلي'})`); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <Press onPress={() => router.back()} style={{ alignSelf: 'flex-start', marginTop: 12 }}><Feather name="arrow-right" size={24} color={C.text} /></Press>
      <Rise style={{ marginTop: 16 }}><T v="h1">الإعدادات</T></Rise>
      {user && (
        <Rise delay={60} style={{ marginTop: 18 }}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' }}><T v="h2" gold>{user.name[0]}</T></View>
            <View style={{ flex: 1 }}><T v="h3">{user.name}</T><T v="small">{'0' + String(user.phone).replace(/^964/, '')}</T></View>
          </Card>
        </Rise>
      )}
      <Rise delay={120} style={{ marginTop: 18 }}>
        <Card>
          <T v="h3" style={{ marginBottom: 4 }}>عنوان الخادم</T>
          <T v="small" style={{ marginBottom: 10 }}>{isDemo() ? '✨ أنت هسه بوضع التجربة — البيانات على هاتفك بس. اكتب عنوان الخادم الحقيقي لما ينطلق.' : 'متصل بخادم حقيقي. اكتب demo للرجوع لوضع التجربة.'}</T>
          <Field value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" textAlign="left" hint="مثلاً: https://azima.iq — للتجربة على نفس الشبكة: http://IP-الكمبيوتر:8080" />
          <GoldButton small title="حفظ وفحص الاتصال" onPress={save} loading={busy} />
        </Card>
      </Rise>
      <Rise delay={180} style={{ marginTop: 18 }}>
        {isDemo() && <GhostButton title="إعادة بيانات التجربة من الصفر" onPress={async () => { await resetDemo(); toast('رجعت البيانات التجريبية'); }} style={{ marginBottom: 12 }} />}
        <GhostButton title="تسجيل خروج" color={C.rose} icon={<Feather name="log-out" size={18} color={C.rose} />} onPress={async () => { await setSession(null); router.replace('/welcome'); }} />
        <T v="small" center style={{ marginTop: 20 }}>عزيمة · الإصدار 1.0</T>
      </Rise>
    </Screen>
  );
}
