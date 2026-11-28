import { useCallback, useState } from 'react';
import { View, ScrollView, RefreshControl, StyleSheet, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { Screen, T, Card, Press, CountUp, Rise, GoldButton, useToast } from '../ui/kit';
import { C, F, goldGrad } from '../ui/theme';
import InviteCard from '../ui/InviteCard';
import { api, getSession } from '../lib/api';
import { iqd, AUD } from '../lib/format';
import { KINDS } from '../shared/texts';

const TYPE = { single: 'مناسبة', bundle: 'باقة العرس', business: 'افتتاح' };

export default function Home() {
  const [pkgs, setPkgs] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();
  const user = getSession()?.user;
  const load = useCallback(async () => {
    try { setPkgs(await api('/az/packages')); } catch (e) { if (e.status === 401) router.replace('/welcome'); else toast(e.message, 'err'); setPkgs((x) => x || []); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  const events = (pkgs || []).flatMap((p) => p.events);
  const tot = events.reduce((t, e) => ({ g: t.g + e.guests, r: t.r + e.responses, v: t.v + e.views }), { g: 0, r: 0, v: 0 });

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.gold} />}>
        <View style={s.header}>
          <View>
            <T v="small">أهلاً بيك</T>
            <T v="h1">{user?.name || ''} 💌</T>
          </View>
          <Press onPress={() => router.push('/settings')} style={s.iconBtn}><Feather name="settings" size={20} color={C.text} /></Press>
        </View>

        {/* الأرقام */}
        <Rise style={{ paddingHorizontal: 20 }}>
          <LinearGradient colors={['rgba(212,175,55,0.22)', 'rgba(212,175,55,0.04)']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={s.hero}>
            <T v="label" style={{ color: C.gold2 }}>مجموع الضيوف المؤكدين</T>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
              <CountUp value={tot.g} style={{ fontSize: 54, lineHeight: 66, color: C.gold2 }} />
              <T v="h3" muted style={{ marginBottom: 12 }}>ضيف</T>
            </View>
            <View style={{ flexDirection: 'row', gap: 22, marginTop: 4 }}>
              <Stat icon="message-circle" v={tot.r} l="رد" />
              <Stat icon="eye" v={tot.v} l="مشاهدة" />
              <Stat icon="mail" v={events.length} l="دعوة" />
            </View>
          </LinearGradient>
        </Rise>

        {/* دعوة جديدة */}
        <Rise delay={120} style={{ paddingHorizontal: 20, marginTop: 14 }}>
          <Press onPress={() => router.push('/create')}>
            <Card style={s.newCard}>
              <LinearGradient colors={goldGrad} style={s.newIcon}><Feather name="plus" size={26} color="#1a1408" /></LinearGradient>
              <View style={{ flex: 1 }}>
                <T v="h2">دعوة جديدة</T>
                <T v="small">عرس، حنة، مشية، افتتاح… بخمس دقايق</T>
              </View>
              <Feather name="chevron-left" size={22} color={C.gold} />
            </Card>
          </Press>
        </Rise>

        {!pkgs && <ActivityIndicator color={C.gold} style={{ marginTop: 50 }} />}
        {pkgs?.length === 0 && (
          <Rise delay={200} style={{ alignItems: 'center', marginTop: 50, paddingHorizontal: 30 }}>
            <T style={{ fontSize: 54, lineHeight: 70 }} center>💌</T>
            <T v="h2" center>ما عندك دعوات بعد</T>
            <T v="small" center>اضغط «دعوة جديدة» واختار من 224 تصميم</T>
          </Rise>
        )}

        {pkgs?.map((p, i) => {
          const needs = p.events.some((e) => e.needsPayment);
          return (
            <Rise key={p.id} delay={180 + i * 80} style={{ marginTop: 26 }}>
              <View style={[s.pkgHead, { paddingHorizontal: 20 }]}>
                <View style={{ flex: 1 }}>
                  <T v="h2" numberOfLines={1}>{p.title}</T>
                  <T v="small">{TYPE[p.type]} · {p.paid ? '✦ مميزة' : needs ? 'بانتظار التفعيل' : 'مجانية'}</T>
                </View>
                {!p.paid && (
                  <Press onPress={() => router.push({ pathname: '/pay', params: { id: p.id, title: p.title, price: p.price } })} style={[s.activate, needs && { backgroundColor: C.gold }]}>
                    <Feather name="star" size={14} color={needs ? '#1a1408' : C.gold} />
                    <T style={{ fontFamily: F.bodyB, fontSize: 13, color: needs ? '#1a1408' : C.gold }}>{needs ? `فعّل — ${iqd(p.price)}` : 'ترقية'}</T>
                  </Press>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 14, paddingTop: 12 }}>
                {p.events.map((e) => (
                  <Press key={e.id} onPress={() => router.push({ pathname: '/event/[id]', params: { id: e.id } })} style={s.evCard}>
                    <View style={s.thumb}>
                      <View style={{ transform: [{ scale: 1 }] }}><InviteCard inv={e} width={168} showText={false} /></View>
                      <LinearGradient colors={['transparent', 'rgba(8,8,12,0.95)']} style={[StyleSheet.absoluteFill, { top: '45%' }]} />
                      <View style={s.kindRow}>
                        <View style={s.kChip}><T style={s.kText}>{KINDS[e.kind].icon} {KINDS[e.kind].ar}</T></View>
                        {e.audience !== 'all' && <View style={[s.kChip, { backgroundColor: 'rgba(212,175,55,0.25)' }]}><T style={[s.kText, { color: C.gold2 }]}>{AUD[e.audience]}</T></View>}
                      </View>
                    </View>
                    <View style={s.evFoot}>
                      <View>
                        <T v="small">جايين</T>
                        <T style={{ fontFamily: F.head, fontSize: 26, lineHeight: 32, color: C.mint }}>{e.guests}</T>
                      </View>
                      <View style={{ alignItems: 'flex-start' }}>
                        <T v="small">{e.responses} رد</T>
                        <T v="small">{e.views} مشاهدة</T>
                      </View>
                    </View>
                  </Press>
                ))}
              </ScrollView>
            </Rise>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const Stat = ({ icon, v, l }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <Feather name={icon} size={14} color={C.muted} />
    <T style={{ fontFamily: F.head, fontSize: 15 }}>{v}</T><T v="small">{l}</T>
  </View>
);

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: 28, padding: 22, borderWidth: 1, borderColor: 'rgba(212,175,55,0.3)' },
  newCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  newIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  pkgHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  activate: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 38, borderRadius: 19, borderWidth: 1, borderColor: C.gold },
  evCard: { width: 190, borderRadius: 24, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  thumb: { height: 190, alignItems: 'center', paddingTop: 11, overflow: 'hidden' },
  kindRow: { position: 'absolute', bottom: 10, right: 10, flexDirection: 'row', gap: 6 },
  kChip: { backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 10, height: 26, borderRadius: 13, justifyContent: 'center' },
  kText: { fontFamily: F.bodyM, fontSize: 12, lineHeight: 18, color: '#fff' },
  evFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', padding: 14 },
  fabWrap: { position: 'absolute', bottom: 28, left: 0, right: 0, alignItems: 'center' },
});
