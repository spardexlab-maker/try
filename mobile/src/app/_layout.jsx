import { useEffect, useState } from 'react';
import { View, Platform, I18nManager } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { ArefRuqaa_400Regular, ArefRuqaa_700Bold } from '@expo-google-fonts/aref-ruqaa';
import { ReadexPro_500Medium, ReadexPro_700Bold } from '@expo-google-fonts/readex-pro';
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';
import { ElMessiri_600SemiBold } from '@expo-google-fonts/el-messiri';
import { ReemKufi_600SemiBold } from '@expo-google-fonts/reem-kufi';
import { ScheherazadeNew_700Bold } from '@expo-google-fonts/scheherazade-new';
import { Vibes_400Regular } from '@expo-google-fonts/vibes';
import { NotoNastaliqUrdu_700Bold } from '@expo-google-fonts/noto-nastaliq-urdu';
import { Lalezar_400Regular } from '@expo-google-fonts/lalezar';
import { Rakkas_400Regular } from '@expo-google-fonts/rakkas';
import { Marhey_600SemiBold } from '@expo-google-fonts/marhey';
import { ToastProvider } from '../ui/kit';
import { C } from '../ui/theme';
import { loadSession } from '../lib/api';

// التطبيق عربي بالكامل
I18nManager.allowRTL(true);
if (Platform.OS === 'web' && typeof document !== 'undefined') { document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar'; }

export default function Root() {
  const [ready, setReady] = useState(false);
  const [fonts] = useFonts({
    ArefRuqaa_400Regular, ArefRuqaa_700Bold, ReadexPro_500Medium, ReadexPro_700Bold,
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_700Bold,
    Amiri_400Regular, Amiri_700Bold, ElMessiri_600SemiBold, ReemKufi_600SemiBold,
    ScheherazadeNew_700Bold, Vibes_400Regular, NotoNastaliqUrdu_700Bold, Lalezar_400Regular, Rakkas_400Regular, Marhey_600SemiBold,
  });
  useEffect(() => { loadSession().finally(() => setReady(true)); }, []);
  if (!fonts || !ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade_from_bottom' }} />
      </ToastProvider>
    </SafeAreaProvider>
  );
}
