import { useCallback, useMemo, useState } from 'react';
import { View, FlatList, StyleSheet, Linking, Platform, Share, ActivityIndicator, Alert } from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen, T, Card, Press, Chip, Field, Rise, Sheet, GoldButton, CountUp, useToast } from '../../ui/kit';
import { C, F } from '../../ui/theme';
import { api, inviteUrl } from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { KINDS } from '../../shared/texts';

const STATUS = {
  sent: { t: 'ما فتح', c: C.faint, bg: 'rgba(255,255,255,0.06)', icon: 'clock' },
  opened: { t: 'فتح الدعوة', c: '#7cc4ff', bg: 'rgba(124,196,255,0.13)', icon: 'eye' },
  yes: { t: 'أكّد', c: C.mint, bg: C.mintSoft, icon: 'check-circle' },
  no: { t: 'اعتذر', c: C.rose, bg: C.roseSoft, icon: 'x-circle' },
};
const FILTERS = [['all', 'الكل'], ['sent', 'ما فتحوا'], ['opened', 'فتحوا وما ردوا'], ['yes', 'أكدوا'], ['no', 'اعتذروا']];

// قائمة المدعوين: رابط شخصي لكل ضيف يرحّب باسمه، وتعرف منو فتح ومنو أكد
export default function Guests() {
  const { id, slug, kind, title } = useLocalSearchParams();
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState('all');
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  const load = useCallback(async () => { try { setList(await api(`/az/events/${id}/guests`)); } catch (e) { toast(e.message, 'err'); setList((x) => x || []); } }, [id]);
  useFocusEffect(useCallback(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]));

  const stats = useMemo(() => {
    const l = list || [];
    return { all: l.length, opened: l.filter((g) => g.status !== 'sent').length, yes: l.filter((g) => g.status === 'yes').length, seats: l.filter((g) => g.status === 'yes').reduce((s, g) => s + (g.count || 0), 0), waiting: l.filter((g) => g.status === 'sent' || g.status === 'opened').length };
  }, [list]);
  const shown = (list || []).filter((g) => filter === 'all' || g.status === filter);

  const message = (g) => {
    const link = `${inviteUrl(slug)}?g=${g.token}`;
    return `أهلاً ${g.name} 🤍\nيشرفنا حضورك ${KINDS[kind]?.ar || ''}${title ? ` ${title}` : ''}${g.seats > 1 ? ` (الدعوة لـ ${g.seats} أشخاص)` : ''}\nافتح دعوتك الخاصة وأكّد حضورك 👇\n${link}`;
  };
  const send = async (g) => {
    const text = encodeURIComponent(message(g));
    const native = g.phone ? `whatsapp://send?phone=${g.phone}&text=${text}` : `whatsapp://send?text=${text}`;
    if (Platform.OS !== 'web' && (await Linking.canOpenURL(native).catch(() => false))) return Linking.openURL(native);
    if (g.phone) return Linking.openURL(`https://wa.me/${g.phone}?text=${text}`);
    Share.share({ message: message(g) });
  };
  const remove = (g) => {
    const go = async () => { await api(`/az/guests/${g.id}`, { method: 'DELETE' }); load(); };
    if (Platform.OS === 'web') return go();
    Alert.alert('حذف من القائمة', g.name, [{ text: 'إلغاء', style: 'cancel' }, { text: 'حذف', style: 'destructive', onPress: go }]);
  };

  const header = (
    <View>
      <View style={s.top}>
        <Press onPress={() => router.back()} style={s.iconBtn}><Feather name="arrow-right" size={20} color={C.text} /></Press>
        <T v="h3">قائمة المدعوين</T>
        <Press onPress={() => setAdding(true)} style={[s.iconBtn, { backgroundColor: C.gold, borderColor: C.gold }]}><Feather name="user-plus" size={19} color="#1a1408" /></Press>
      </View>
      <Rise style={{ paddingHorizontal: 20 }}>
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Stat v={stats.all} l="مدعو" />
          <Stat v={stats.opened} l="فتحوا" color="#7cc4ff" />
          <Stat v={stats.yes} l="أكدوا" color={C.mint} />
          <Stat v={stats.seats} l="شخص جاي" color={C.gold2} />
        </Card>
      </Rise>
      {stats.waiting > 0 && <T v="small" center style={{ marginTop: 10 }}>⏳ {stats.waiting} لسه ما ردّوا — ذكّرهم برسالة شخصية</T>}
      <FlatList horizontal data={FILTERS} keyExtractor={([k]) => k} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 14 }}
        renderItem={({ item: [k, t] }) => <Chip label={t} active={filter === k} onPress={() => setFilter(k)} />} />
    </View>
  );

  return (
    <Screen padded={false}>
      {!list ? <ActivityIndicator color={C.gold} style={{ marginTop: 120 }} /> : (
        <FlatList data={shown} keyExtractor={(g) => String(g.id)} ListHeaderComponent={header} contentContainerStyle={{ paddingBottom: 60 }}
          ListEmptyComponent={
            <Rise style={{ alignItems: 'center', padding: 30 }}>
              <T style={{ fontSize: 46, lineHeight: 60 }} center>👥</T>
              <T v="h2" center>{list.length ? 'ماكو أحد بهذا الفلتر' : 'ضيف أسماء المدعوين'}</T>
              <T v="small" center style={{ maxWidth: 290 }}>كل ضيف ياخذ رابط خاص بيه — الدعوة ترحب باسمه، وانت تعرف إذا فتحها وأكد</T>
              {!list.length && <GoldButton title="ضيف مدعوين" onPress={() => setAdding(true)} style={{ marginTop: 18, width: 220 }} icon={<Feather name="user-plus" size={18} color="#1a1408" />} />}
            </Rise>
          }
          renderItem={({ item: g }) => {
            const st = STATUS[g.status];
            return (
              <View style={s.row}>
                <View style={[s.avatar, { backgroundColor: st.bg }]}><T style={{ fontFamily: F.head, color: st.c }}>{g.name.trim()[0]}</T></View>
                <View style={{ flex: 1 }}>
                  <T v="h3" numberOfLines={1}>{g.name}{g.seats > 1 ? <T v="small">  · {g.seats} أشخاص</T> : null}</T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={[s.pill, { backgroundColor: st.bg }]}><Feather name={st.icon} size={11} color={st.c} /><T style={{ fontFamily: F.bodyM, fontSize: 11, color: st.c }}>{st.t}{g.status === 'yes' ? ` · ${g.count}` : ''}</T></View>
                    {g.opened_at && <T v="small">{timeAgo(g.opened_at)}</T>}
                  </View>
                  {!!g.message && <T v="small" numberOfLines={2}>💬 {g.message}</T>}
                </View>
                <Press onPress={() => send(g)} style={s.wa}><Feather name="send" size={17} color={C.wa} /></Press>
                <Press onPress={() => remove(g)} style={{ padding: 6 }}><Feather name="trash-2" size={16} color={C.faint} /></Press>
              </View>
            );
          }} />
      )}
      <AddSheet open={adding} onClose={() => setAdding(false)} eventId={id} onAdded={() => { setAdding(false); load(); }} />
    </Screen>
  );
}

const Stat = ({ v, l, color = C.text }) => (
  <View style={{ alignItems: 'center' }}><CountUp value={v} style={{ fontSize: 26, lineHeight: 34, color, textAlign: 'center' }} /><T v="small" center>{l}</T></View>
);

function AddSheet({ open, onClose, eventId, onAdded }) {
  const [one, setOne] = useState({ name: '', phone: '', seats: '1' });
  const [bulk, setBulk] = useState('');
  const [mode, setMode] = useState('one');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  // كل سطر: الاسم، الهاتف، عدد الأشخاص
  const parsed = bulk.split('\n').map((l) => l.split(/[,،\t]/).map((x) => x.trim())).filter((r) => r[0]).map(([name, phone, seats]) => ({ name, phone: /\d{10}/.test(phone || '') ? phone : '', seats: Number(seats) || 1 }));
  const submit = async () => {
    const guests = mode === 'one' ? [{ ...one, seats: Number(one.seats) || 1 }] : parsed;
    setBusy(true);
    try { const r = await api(`/az/events/${eventId}/guests`, { method: 'POST', body: { guests } }); toast(`انضاف ${r.added} مدعو`); setOne({ name: '', phone: '', seats: '1' }); setBulk(''); onAdded(); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return (
    <Sheet open={open} onClose={onClose} title="ضيف مدعوين">
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
        <Chip label="واحد واحد" active={mode === 'one'} onPress={() => setMode('one')} />
        <Chip label="لصق قائمة" active={mode === 'bulk'} onPress={() => setMode('bulk')} />
      </View>
      {mode === 'one' ? (
        <>
          <Field label="الاسم" value={one.name} onChangeText={(v) => setOne({ ...one, name: v })} placeholder="مثلاً: أبو حيدر" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="الهاتف (للواتساب)" value={one.phone} onChangeText={(v) => setOne({ ...one, phone: v })} keyboardType="phone-pad" textAlign="left" placeholder="07XX…" style={{ flex: 2 }} />
            <Field label="عدد الأشخاص" value={one.seats} onChangeText={(v) => setOne({ ...one, seats: v.replace(/\D/g, '') })} keyboardType="number-pad" textAlign="center" style={{ flex: 1 }} />
          </View>
        </>
      ) : (
        <Field label="كل سطر: الاسم، الهاتف، عدد الأشخاص" multiline value={bulk} onChangeText={setBulk} placeholder={'أبو حيدر، 07701234567، 4\nعائلة الجبوري، 07801234567، 6\nسيد جاسم'} hint={parsed.length ? `${parsed.length} مدعو جاهز للإضافة` : undefined} />
      )}
      <GoldButton title={mode === 'one' ? 'إضافة' : `إضافة ${parsed.length || ''}`} onPress={submit} loading={busy} disabled={mode === 'one' ? !one.name.trim() : !parsed.length} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, height: 22, borderRadius: 11 },
  wa: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(37,211,102,0.13)', alignItems: 'center', justifyContent: 'center' },
});
