import { View, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Press } from '../ui/kit';
import Web from '../ui/Web';
import { apiBase, isDemo, api } from '../lib/api';
import { useEffect, useState } from 'react';
import NativePreview from '../ui/NativePreview';
import { getDraftPreview } from '../lib/draft';
import { b64url } from '../lib/b64';

// معاينة الدعوة كما يشوفها الضيف بالضبط (ظرف، حركة، موسيقى)
export default function Preview() {
  const { slug } = useLocalSearchParams();
  const ins = useSafeAreaInsets();
  const draft = getDraftPreview();
  const [ev, setEv] = useState(null);
  useEffect(() => { if (isDemo() && slug) api('/az/packages').then((p) => setEv(p.flatMap((x) => x.events).find((e) => e.slug === slug))); }, [slug]);
  if (isDemo()) {
    const inv = slug ? ev : draft;
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        {inv && <NativePreview inv={inv} />}
        <Press onPress={() => router.back()} style={[s.close, { top: ins.top + 10 }]}><Feather name="x" size={22} color="#fff" /></Press>
      </View>
    );
  }
  const uri = slug ? `${apiBase()}/inv/${slug}?preview=1` : `${apiBase()}/azima/preview#${b64url(JSON.stringify({ ...draft, opener: true }))}`;
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <Web uri={uri} />
      <Press onPress={() => router.back()} style={[s.close, { top: ins.top + 10 }]}><Feather name="x" size={22} color="#fff" /></Press>
    </View>
  );
}
const s = StyleSheet.create({ close: { position: 'absolute', right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' } });
