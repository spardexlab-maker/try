import { useCallback, useState } from 'react';
import { View, ScrollView, StyleSheet, Share, Linking, Platform, Alert, ActivityIndicator, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { Feather } from '@expo/vector-icons';
import { Screen, T, Card, Press, CountUp, Rise, Chip, GoldButton, GhostButton, useToast } from '../../ui/kit';
import { C, F } from '../../ui/theme';
import InviteCard from '../../ui/InviteCard';
import { api, inviteUrl } from '../../lib/api';
import { iqd, timeAgo, AUD } from '../../lib/format';
import { KINDS, dateParts, timeLabel } from '../../shared/texts';

export default function EventScreen() {
  const { id } = useLocalSearchParams();
  const [data, setData] = useState(null);
  const [rsvps, setRsvps] = useState(null);
  const [filter, setFilter] = useState('yes');
  const toast = useToast();
  const { width } = useWindowDimensions();

  const load = useCallback(async () => {
    try {
      const pkgs = await api('/az/packages');
      for (const p of pkgs) { const e = p.events.find((x) => String(x.id) === String(id)); if (e) { setData({ e, p }); break; } }
      setRsvps(await api(`/az/events/${id}/rsvps`));
    } catch (e) { toast(e.message, 'err'); }
  }, [id]);
  // تحديث مباشر كل 15 ثانية والشاشة مفتوحة
  useFocusEffect(useCallback(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]));

  if (!data) return <Screen><ActivityIndicator color={C.gold} style={{ marginTop: 120 }} /></Screen>;
  const { e, p } = data;
  const url = inviteUrl(e.slug);
  const label = `${KINDS[e.kind].icon} ${KINDS[e.kind].ar}${e.audience !== 'all' ? ` · ${AUD[e.audience]}` : ''}`;
  const msg = `${KINDS[e.kind].icon} دعوة ${KINDS[e.kind].ar}${e.fields.groom ? ` ${e.fields.groom}${e.fields.bride ? ' و ' + e.fields.bride : ''}` : ''}\nافتح الدعوة وأكّد حضورك 🤍\n${url}`;
  const whatsapp = async () => {
    const wa = `whatsapp://send?text=${encodeURIComponent(msg)}`;
    if (Platform.OS !== 'web' && (await Linking.canOpenURL(wa).catch(() => false))) Linking.openURL(wa);
    else Linking.openURL(`https://wa.me/?text=${encodeURIComponent(msg)}`);
  };
  const copy = async () => { await Clipboard.setStringAsync(url); toast('تم نسخ الرابط'); };
  const dup = async () => {
    const aud = e.audience === 'men' ? 'women' : e.audience === 'women' ? 'men' : 'women';
    await api(`/az/events/${e.id}/duplicate`, { method: 'POST', body: { audience: aud } });
    toast(`انضافت دعوة ${AUD[aud]}`); router.back();
  };
  const del = () => {
    const go = async () => { await api(`/az/events/${e.id}`, { method: 'DELETE' }); toast('انحذفت الدعوة'); router.back(); };
    if (Platform.OS === 'web') { if (confirm('حذف هذي الدعوة؟')) go(); return; }
    Alert.alert('حذف الدعوة', 'متأكد؟ راح تنحذف ردود الضيوف أيضاً', [{ text: 'إلغاء', style: 'cancel' }, { text: 'حذف', style: 'destructive', onPress: go }]);
  };
  const yes = (rsvps || []).filter((r) => r.attending);
  const no = (rsvps || []).filter((r) => !r.attending);
  const list = filter === 'yes' ? yes : filter === 'no' ? no : (rsvps || []).filter((r) => r.message);
  const dp = dateParts(e.fields.date);
  const cardW = Math.min(width * 0.5, 220);

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>
        <View style={s.top}>
          <Press onPress={() => router.back()} style={s.iconBtn}><Feather name="arrow-right" size={20} color={C.text} /></Press>
          <T v="h3">{label}</T>
          <Press onPress={del} style={s.iconBtn}><Feather name="trash-2" size={18} color={C.rose} /></Press>
        </View>

        <Rise style={{ alignItems: 'center', marginTop: 6 }}>
          <Press onPress={() => router.push({ pathname: '/preview', params: { slug: e.slug } })} scaleTo={0.97}>
            <View style={{ shadowColor: C.gold, shadowOpacity: 0.35, shadowRadius: 26, elevation: 14, borderRadius: 16 }}><InviteCard inv={e} width={cardW} /></View>
            <View style={s.playBadge}><Feather name="play" size={14} color="#1a1408" /><T style={{ fontFamily: F.bodyB, fontSize: 12, color: '#1a1408' }}>معاينة متحركة</T></View>
          </Press>
          {dp && <T v="small" center style={{ marginTop: 14 }}>{dp.day} {dp.num} {dp.month} {dp.year}{e.fields.time ? ` · ${timeLabel(e.fields.time)}` : ''}{e.fields.venue ? ` · ${e.fields.venue}` : ''}</T>}
        </Rise>

        {e.needsPayment && (
          <Rise delay={80} style={{ paddingHorizontal: 20, marginTop: 16 }}>
            <Card glow style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Feather name="lock" size={20} color={C.gold} />
              <View style={{ flex: 1 }}><T v="h3">الدعوة غير مفعّلة</T><T v="small">تستخدم ميزات مميزة — الضيوف ما يگدرون يفتحونها قبل التفعيل</T></View>
              <GoldButton small title={iqd(p.price)} onPress={() => router.push({ pathname: '/pay', params: { id: p.id, title: p.title, price: p.price } })} />
            </Card>
          </Rise>
        )}

        <Rise delay={120} style={{ paddingHorizontal: 20, marginTop: 18 }}>
          <LinearGradient colors={['rgba(79,214,174,0.20)', 'rgba(79,214,174,0.03)']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={s.counter}>
            <View style={{ flex: 1 }}>
              <T v="label" style={{ color: C.mint }}>ضيوف مؤكدين</T>
              <CountUp value={e.guests} style={{ fontSize: 60, lineHeight: 72, color: C.mint }} />
            </View>
            <View style={{ gap: 8 }}>
              <Mini icon="message-circle" v={e.responses} l="رد" />
              <Mini icon="x-circle" v={e.declined} l="اعتذار" />
              <Mini icon="eye" v={e.views} l="مشاهدة" />
            </View>
          </LinearGradient>
        </Rise>

        <Rise delay={170} style={{ paddingHorizontal: 20, marginTop: 18 }}>
          <Card>
            <T v="h3">🔗 الرابط العام — دزه لأي أحد</T>
            <T v="small" style={{ marginTop: 2 }}>اللي يفتحه يكتب اسمه وعدد الحضور ويأكد، وإنت يزيد عندك العداد</T>
            <Press onPress={copy} style={{ marginTop: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.3)' }}>
              <T numberOfLines={1} style={{ fontFamily: 'monospace', fontSize: 12, color: C.gold2, textAlign: 'left', writingDirection: 'ltr' }}>{url}</T>
            </Press>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <GoldButton small title="نسخ الرابط" onPress={copy} style={{ flex: 1 }} icon={<Feather name="copy" size={16} color="#1a1408" />} />
              <GhostButton small title="واتساب" color={C.wa} onPress={whatsapp} style={{ flex: 1 }} />
            </View>
          </Card>
        </Rise>
        <Rise delay={180} style={s.actions}>
          <Action icon="send" label="واتساب" color={C.wa} onPress={whatsapp} />
          <Action icon="share-2" label="مشاركة" onPress={() => Share.share({ message: msg })} />
          <Action icon="link" label="نسخ" onPress={copy} />
          <Action icon="edit-3" label="تعديل" onPress={() => router.push({ pathname: '/create', params: { edit: e.id } })} />
        </Rise>
        <Rise delay={200} style={{ paddingHorizontal: 20, marginTop: 18 }}>
          <Press onPress={() => router.push({ pathname: '/guests/[id]', params: { id: e.id, slug: e.slug, kind: e.kind, title: e.fields.groom ? `${e.fields.groom}${e.fields.bride ? ' و ' + e.fields.bride : ''}` : (e.fields.business || e.fields.name || '') } })}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ width: 50, height: 50, borderRadius: 18, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' }}><Feather name="users" size={22} color={C.gold} /></View>
              <View style={{ flex: 1 }}>
                <T v="h3">قائمة المدعوين (اختياري)</T>
                <T v="small">{e.invited ? `${e.invited} مدعو · ${e.opened} فتحوا الدعوة` : 'رابط شخصي لكل ضيف يرحّب باسمه — وتعرف منو فتح'}</T>
              </View>
              <Feather name="chevron-left" size={20} color={C.gold} />
            </Card>
          </Press>
        </Rise>
        <Rise delay={220} style={{ paddingHorizontal: 20 }}>
          <Press onPress={dup} style={s.dup}><Feather name="copy" size={15} color={C.muted} /><T v="small">{e.audience === 'men' ? 'سوّي نسخة للنساء' : e.audience === 'women' ? 'سوّي نسخة للرجال' : 'سوّي نسخة منفصلة للنساء'}</T></Press>
        </Rise>

        <View style={{ paddingHorizontal: 20, marginTop: 22 }}>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <Chip label={`جايين ${yes.length}`} active={filter === 'yes'} onPress={() => setFilter('yes')} color={C.mint} />
            <Chip label={`معتذرين ${no.length}`} active={filter === 'no'} onPress={() => setFilter('no')} color={C.rose} />
            <Chip label="التهاني" active={filter === 'msg'} onPress={() => setFilter('msg')} />
          </View>
          {!rsvps && <ActivityIndicator color={C.gold} />}
          {rsvps && list.length === 0 && <Card><T center muted>لسه ماكو ردود هنا — دز الرابط بالواتساب 💌</T></Card>}
          {list.map((r, i) => (
            <Rise key={r.id} delay={Math.min(i * 40, 400)}>
              <View style={s.row}>
                <View style={[s.avatar, { backgroundColor: r.attending ? C.mintSoft : C.roseSoft }]}><T style={{ fontFamily: F.head, color: r.attending ? C.mint : C.rose }}>{r.name.trim()[0]}</T></View>
                <View style={{ flex: 1 }}>
                  <T v="h3" numberOfLines={1}>{r.name}</T>
                  {r.message ? <T v="small" numberOfLines={3}>💬 {r.message}</T> : <T v="small">{timeAgo(r.created_at)}</T>}
                </View>
                {r.attending ? <View style={s.countPill}><Feather name="users" size={13} color={C.mint} /><T style={{ fontFamily: F.head, color: C.mint }}>{r.count}</T></View> : <T v="small" style={{ color: C.rose }}>معتذر</T>}
              </View>
            </Rise>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const Mini = ({ icon, v, l }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Feather name={icon} size={13} color={C.muted} /><T style={{ fontFamily: F.head, fontSize: 14 }}>{v}</T><T v="small">{l}</T></View>
);
const Action = ({ icon, label, onPress, color = C.text }) => (
  <Press onPress={onPress} style={s.action}>
    <View style={[s.actIcon, color === C.wa && { backgroundColor: 'rgba(37,211,102,0.15)', borderColor: 'rgba(37,211,102,0.4)' }]}><Feather name={icon} size={20} color={color} /></View>
    <T v="small" center style={{ color: C.text }}>{label}</T>
  </Press>
);

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  playBadge: { position: 'absolute', bottom: -14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.gold, paddingHorizontal: 14, height: 30, borderRadius: 15 },
  counter: { flexDirection: 'row', alignItems: 'center', borderRadius: 28, padding: 22, borderWidth: 1, borderColor: 'rgba(79,214,174,0.3)' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 18 },
  action: { alignItems: 'center', gap: 6, width: 76 },
  actIcon: { width: 58, height: 58, borderRadius: 20, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  dup: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: C.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  countPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.mintSoft, paddingHorizontal: 12, height: 32, borderRadius: 16 },
});
