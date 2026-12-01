import { useState } from 'react';
import { View, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Screen, T, Field, GoldButton, Press, Rise, useToast } from './kit';
import { C } from './theme';
import { api, setSession } from '../lib/api';
import { registerPush } from '../lib/push';

export function AuthForm({ mode }) {
  const isReg = mode === 'register';
  const [f, setF] = useState({ name: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const submit = async () => {
    setBusy(true);
    try {
      const r = await api(isReg ? '/az/auth/register' : '/az/auth/login', { method: 'POST', body: f });
      await setSession(r);
      registerPush();
      toast(isReg ? `أهلاً ${r.user.name} — عندك دعوة مجانية بانتظارك 💌` : `هلا ${r.user.name} 👋`);
      router.replace(isReg ? '/create' : '/home');
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 30 }} keyboardShouldPersistTaps="handled">
          <Press onPress={() => router.back()} style={{ alignSelf: 'flex-start', marginBottom: 20 }}><T v="h2" muted>→</T></Press>
          <Rise><T v="display" style={{ color: C.gold2 }}>{isReg ? 'أهلاً بيك' : 'هلا من جديد'}</T></Rise>
          <Rise delay={80}><T v="body" muted style={{ marginBottom: 28 }}>{isReg ? 'حساب واحد لكل مناسباتك — والعداد يوصلك لحظة بلحظة' : 'شوف منو أكد حضوره'}</T></Rise>
          <Rise delay={160}>
            {isReg && <Field label="اسمك" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} placeholder="مثلاً: أبو علي" />}
            <Field label="رقم الهاتف أو الإيميل" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} placeholder="07XX XXX XXXX  أو  name@mail.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textAlign="left" />
            <Field label="كلمة المرور" value={f.password} onChangeText={(v) => setF({ ...f, password: v })} secureTextEntry placeholder="6 أحرف على الأقل" />
          </Rise>
          <Rise delay={240} style={{ marginTop: 10 }}>
            <GoldButton title={isReg ? 'سوّي حسابي' : 'دخول'} onPress={submit} loading={busy} />
            <Press onPress={() => router.replace(isReg ? '/login' : '/register')} style={{ marginTop: 18 }}>
              <T center muted>{isReg ? 'عندك حساب؟ ' : 'ما عندك حساب؟ '}<T gold>{isReg ? 'دخول' : 'سوّي حساب'}</T></T>
            </Press>
          </Rise>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
