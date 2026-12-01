import { useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView, FlatList, StyleSheet, Animated, Switch, Image, ActivityIndicator, useWindowDimensions, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen, T, Card, Press, Chip, Field, Rise, Sheet, GoldButton, GhostButton, haptic, useToast } from '../ui/kit';
import { C, F, goldGrad } from '../ui/theme';
import InviteCard from '../ui/InviteCard';
import { DESIGNS, PALETTES, STYLES, LUX, OPENINGS, designById } from '../shared/designs';
import { TRACKS } from '../shared/tracks';
import { TRACK_ASSETS } from '../lib/trackAssets';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { KINDS, HEADERS, textsFor, fieldsFor, fill, dateParts, timeLabel } from '../shared/texts';
import { api, fileToDataUrl, apiBase } from '../lib/api';
import { iqd } from '../lib/format';
import { setDraftPreview } from '../lib/draft';
import { NAME_FONTS } from '../shared/fonts';

const ND = Platform.OS !== 'web';
const TYPES = [
  { type: 'bundle', title: 'باقة العرس', sub: 'مشية + حنة + عرس', kinds: ['mashya', 'henna', 'wedding'], icon: '💍', price: 30000, was: 45000 },
  { type: 'single', title: 'مناسبة وحدة', sub: 'زفاف، حنة، خطوبة، تخرج…', icon: '💌', price: 15000 },
  { type: 'business', title: 'افتتاح', sub: 'محل، مطعم، شركة', kinds: ['opening'], icon: '🎊', price: 25000 },
];
const SINGLE_KINDS = ['wedding', 'henna', 'mashya', 'engagement', 'graduation', 'birthday', 'aqiqa', 'other'];
const STEPS = ['المناسبة', 'اللغة', 'التصميم', 'النص', 'التفاصيل', 'الإضافات', 'جاهزة'];
const MUSIC = [['', 'بدون موسيقى', 'volume-x'], ...TRACKS.map(([k, t, c]) => [k, t, c === 'oriental' ? 'disc' : 'music']), ['oud', 'عود مولّد', 'music'], ['qanun', 'قانون مولّد', 'music'], ['zaffa', 'دفوف مولّدة', 'disc'], ['piano', 'بيانو مولّد', 'music']];
const AUD_LABEL = { all: 'الكل', men: 'الرجال', women: 'النساء' };
const initial = { type: 'bundle', kind: 'wedding', split: false, lang: 'ar', design: 'p0-s0-o0', header: 'bism', texts: {}, custom: {}, fields: {}, ev: {}, photo_url: null, music: '', rsvp: true };

const kindsOf = (s) => TYPES.find((t) => t.type === s.type)?.kinds || [s.kind];
const audsOf = (s) => (s.split ? ['men', 'women'] : ['all']);
function buildEvents(s) {
  return kindsOf(s).flatMap((kind) => audsOf(s).map((aud) => ({
    kind, audience: aud, lang: s.lang, design: s.design, header: s.header || null,
    text_id: s.custom[kind] ? null : s.texts[kind] || textsFor(kind, s.lang)[0]?.id, custom_text: s.custom[kind] || null,
    fields: { ...s.fields, ...(s.ev[kind]?.[aud] || {}) }, photo_url: s.photo_url, music: s.music || null, rsvp: s.rsvp,
  })));
}

export default function Create() {
  const { edit } = useLocalSearchParams();
  const editing = !!edit;
  const [s, setS] = useState(initial);
  const [step, setStep] = useState(editing ? 2 : 0);
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const ins = useSafeAreaInsets();
  const set = (patch) => setS((x) => ({ ...x, ...patch }));
  const progress = useRef(new Animated.Value(0)).current;
  const scroller = useRef(null);
  useEffect(() => { Animated.spring(progress, { toValue: (step + 1) / STEPS.length, useNativeDriver: false, bounciness: 4 }).start(); scroller.current?.scrollTo?.({ y: 0, animated: false }); }, [step]);

  useEffect(() => {
    if (!editing) return;
    api('/az/packages').then((pkgs) => {
      const e = pkgs.flatMap((p) => p.events).find((x) => String(x.id) === String(edit));
      if (!e) { router.back(); return; }
      const { date, time, venue, address, map, note, ...rest } = e.fields;
      setS({ ...initial, type: 'single', kind: e.kind, lang: e.lang, design: e.design, header: e.header || '', texts: { [e.kind]: e.text_id }, custom: { [e.kind]: e.custom_text || '' },
        fields: rest, ev: { [e.kind]: { all: { date, time, venue, address, map, note } } }, photo_url: e.photo_url, music: e.music || '', rsvp: !!e.rsvp, audience: e.audience });
      setLoading(false);
    });
  }, [edit]);

  const kinds = kindsOf(s);
  const d = designById(s.design);
  const premium = !d.free || !!s.music || !!s.photo_url;
  const type = TYPES.find((t) => t.type === s.type);
  const sample = useMemo(() => ({ ...buildEvents(s)[buildEvents(s).length - 1], audience: editing ? s.audience : buildEvents(s).at(-1).audience }), [s]);

  const preview = () => { setDraftPreview(sample); router.push('/preview'); };
  const save = async () => {
    setBusy(true);
    try {
      if (editing) {
        const [ev] = buildEvents(s);
        await api(`/az/events/${edit}`, { method: 'PUT', body: { ...ev, audience: s.audience } });
        toast('انحفظت التعديلات ✨'); router.back();
      } else {
        const f = s.fields;
        const title = f.groom ? `${f.groom}${f.bride ? ' و ' + f.bride : ''}` : f.business || f.name || f.baby || KINDS[kinds[0]].ar;
        await api('/az/packages', { method: 'POST', body: { type: s.type, title, events: buildEvents(s) } });
        haptic('success'); toast('دعوتك جاهزة 🎉 دزها بالواتساب');
        router.replace('/home');
      }
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  const next = () => { haptic(); step < STEPS.length - 1 ? setStep(step + 1) : save(); };

  if (loading) return <Screen><ActivityIndicator color={C.gold} style={{ marginTop: 120 }} /></Screen>;

  return (
    <Screen padded={false}>
      <View style={st.top}>
        <Press onPress={() => (step > (editing ? 2 : 0) ? setStep(step - 1) : router.back())} style={st.iconBtn}><Feather name="arrow-right" size={20} color={C.text} /></Press>
        <View style={{ flex: 1, marginHorizontal: 14 }}>
          <T v="small" center>{`${step + 1} / ${STEPS.length} · ${STEPS[step]}`}</T>
          <View style={st.track}><Animated.View style={[st.fill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}><LinearGradient colors={goldGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} /></Animated.View></View>
        </View>
        <Press onPress={preview} style={st.iconBtn}><Feather name="eye" size={19} color={C.gold} /></Press>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {step === 2 ? (
          <StepDesign s={s} set={set} sample={sample} />
        ) : (
          <ScrollView ref={scroller} contentContainerStyle={{ padding: 20, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
            <Rise key={step}>
              {step === 0 && <StepOccasion s={s} set={set} />}
              {step === 1 && <StepLang s={s} set={set} />}
              {step === 3 && <StepText s={s} set={set} kinds={kinds} />}
              {step === 4 && <StepDetails s={s} set={set} kinds={kinds} auds={audsOf(s)} />}
              {step === 5 && <StepExtras s={s} set={set} />}
              {step === 6 && <StepReview s={s} sample={sample} premium={premium} type={type} editing={editing} onPreview={preview} />}
            </Rise>
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <LinearGradient colors={['rgba(8,8,12,0)', 'rgba(8,8,12,0.96)', '#08080c']} style={[st.bottom, { paddingBottom: ins.bottom + 14 }]} pointerEvents="box-none">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            {premium ? <T v="small" style={{ color: C.gold2 }}>✦ مميزة · {iqd((type?.price || 15000) + (d.lux ? 10000 : 0))}</T> : <T v="small" style={{ color: C.mint }}>مجانية</T>}
          </View>
          <GoldButton title={step === STEPS.length - 1 ? (editing ? 'احفظ' : 'احفظ الدعوة') : 'التالي'} onPress={next} loading={busy} style={{ minWidth: 170 }}
            icon={step === STEPS.length - 1 ? <Feather name="check" size={18} color="#1a1408" /> : <Feather name="arrow-left" size={18} color="#1a1408" />} />
        </View>
      </LinearGradient>
    </Screen>
  );
}

const H = ({ t, sub }) => <View style={{ marginBottom: 18 }}><T v="h1">{t}</T>{sub && <T v="small">{sub}</T>}</View>;
const Option = ({ active, onPress, children, style }) => (
  <Press onPress={onPress} style={[st.option, active && st.optionOn, style]}>{children}{active && <View style={st.tick}><Feather name="check" size={13} color="#1a1408" /></View>}</Press>
);

function StepOccasion({ s, set }) {
  return (
    <>
      <H t="شنو المناسبة؟" sub="الباقة أرخص من شراء كل دعوة لوحدها" />
      <View style={{ gap: 12 }}>
        {TYPES.map((t) => (
          <Option key={t.type} active={s.type === t.type} onPress={() => set({ type: t.type })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <T style={{ fontSize: 34, lineHeight: 46 }}>{t.icon}</T>
            <View style={{ flex: 1 }}>
              <T v="h2">{t.title}</T><T v="small">{t.sub}</T>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}><T style={{ fontFamily: F.head, color: C.gold2 }}>{iqd(t.price)}</T>{t.was && <T v="small" style={{ textDecorationLine: 'line-through' }}>{iqd(t.was)}</T>}</View>
            </View>
          </Option>
        ))}
      </View>
      {s.type === 'single' && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
          {SINGLE_KINDS.map((k) => (
            <View key={k} style={{ width: '31.5%' }}><Option active={s.kind === k} onPress={() => set({ kind: k })} style={{ alignItems: 'center', paddingVertical: 14 }}>
              <T style={{ fontSize: 26, lineHeight: 36 }} center>{KINDS[k].icon}</T><T v="small" center style={{ color: C.text }}>{KINDS[k].ar}</T>
            </Option></View>
          ))}
        </View>
      )}
      <Card style={{ marginTop: 20 }}><T v="small">✨ مجاناً: 24 تصميم وتأكيد حضور حتى 20 ضيف. المميز: كل التصاميم، موسيقى، صور، وتأكيدات بلا حدود.</T></Card>
    </>
  );
}

function StepLang({ s, set }) {
  return (
    <>
      <H t="اللغة والمدعوين" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[['ar', 'العربية', 'ع'], ['ku', 'کوردی', 'ک'], ['en', 'English', 'En']].map(([k, t, l]) => (
          <Option key={k} active={s.lang === k} onPress={() => set({ lang: k, texts: {}, header: k === 'en' ? 'together' : k === 'ku' ? '' : 'bism' })} style={{ flex: 1, alignItems: 'center', paddingVertical: 18 }}>
            <T style={{ fontFamily: F.head, fontSize: 30, lineHeight: 40, color: C.gold2 }} center>{l}</T><T v="small" center style={{ color: C.text }}>{t}</T>
          </Option>
        ))}
      </View>
      <T v="h2" style={{ marginTop: 28, marginBottom: 12 }}>منو المدعوين؟</T>
      <View style={{ gap: 12 }}>
        <Option active={!s.split} onPress={() => set({ split: false })}><T v="h3">👨‍👩‍👧‍👦  دعوة وحدة للكل</T><T v="small">رابط واحد لكل الضيوف</T></Option>
        <Option active={s.split} onPress={() => set({ split: true })}><T v="h3">🧔 | 🧕  رجال ونساء منفصلين</T><T v="small">رابطين — كل واحد بوقته ومكانه وعداد حضوره</T></Option>
      </View>
    </>
  );
}

function StepDesign({ s, set, sample }) {
  const { width } = useWindowDimensions();
  const [pf, setPf] = useState(null);
  const [sf, setSf] = useState(null);
  const [freeOnly, setFreeOnly] = useState(false);
  const [lux, setLux] = useState(() => /^lux-/.test(s.design || ''));
  const list = useMemo(() => (lux ? LUX : DESIGNS.filter((d) => (pf === null || d.p === pf) && (sf === null || d.s === sf) && (!freeOnly || d.free))), [lux, pf, sf, freeOnly]);
  const cardW = (Math.min(width, 520) - 20 * 2 - 14) / 2;
  const inv = useMemo(() => ({ ...sample, photo_url: null, fields: { ...sample.fields, groom: sample.fields.groom || 'العريس', bride: sample.fields.bride || 'العروس' } }), [sample.kind, sample.lang, sample.header, sample.text_id, sample.fields.groom, sample.fields.bride]);
  const header = (
    <View style={{ paddingBottom: 10 }}>
      <H t="اختار التصميم" sub={`${DESIGNS.length + LUX.length} تصميم · منها ${LUX.length} فاخر مرسوم يدوياً`} />
      <View style={st.luxTabs}>
        <Press onPress={() => setLux(true)} style={[st.luxTab, { overflow: 'hidden' }]}>
          {lux && <LinearGradient colors={['#b8902f', '#f6e3a0', '#c79a3a', '#fff4c8', '#a07726']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
          <T style={{ fontFamily: F.head, fontSize: 13, color: lux ? '#1a1408' : C.gold2 }}>✦ الفاخرة ({LUX.length})</T>
        </Press>
        <Press onPress={() => setLux(false)} style={[st.luxTab, !lux && { backgroundColor: '#fff' }]}>
          <T style={{ fontFamily: F.head, fontSize: 13, color: !lux ? '#1a1408' : C.muted }}>كل التصاميم ({DESIGNS.length})</T>
        </Press>
      </View>
      {lux ? <T v="small" style={{ marginTop: 6 }}>مرسومة بالكامل بزخارف فويل — بوابة عشتار، تذهيب، كليم كردي، ليالي بغداد…</T> : (<>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
        <Chip label="كل الألوان" active={pf === null} onPress={() => setPf(null)} />
        {PALETTES.map((p, i) => (
          <Press key={p.name} onPress={() => setPf(i)} style={[st.swatch, pf === i && { borderColor: '#fff', transform: [{ scale: 1.1 }] }]}>
            <LinearGradient colors={[p.bg[1], p.accent]} style={StyleSheet.absoluteFill} />
          </Press>
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
        <Chip label="كل الأنماط" active={sf === null} onPress={() => setSf(null)} />
        {STYLES.map((x, i) => <Chip key={x.name} label={x.name} active={sf === i} onPress={() => setSf(i)} />)}
        <Chip label="المجانية فقط" active={freeOnly} onPress={() => setFreeOnly(!freeOnly)} color={C.mint} />
      </ScrollView>
      </>)}
    </View>
  );
  return (
    <FlatList data={list} key={lux ? 'lux' : 'grid'} numColumns={2} keyExtractor={(d) => d.id} ListHeaderComponent={header}
      contentContainerStyle={{ padding: 20, paddingBottom: 150 }} columnWrapperStyle={{ gap: 14 }} initialNumToRender={6} windowSize={5} removeClippedSubviews
      renderItem={({ item: d }) => (
        <Press onPress={() => set({ design: d.id })} style={[st.dCard, { width: cardW }, s.design === d.id && st.dCardOn]}>
          <View style={{ backgroundColor: d.palette ? d.palette.bg[1] : PALETTES[d.p].bg[1], padding: 6, alignItems: 'center' }}><InviteCard inv={{ ...inv, design: d.id }} width={cardW - 12} /></View>
          <View style={st.dFoot}>
            <T v="small" numberOfLines={1} style={{ color: C.text, flex: 1 }}>{d.name}</T>
            {d.palette ? <T v="small" style={{ color: C.gold2 }}>✦ فاخر</T> : d.free ? <T v="small" style={{ color: C.mint }}>مجاني</T> : <Feather name="star" size={13} color={C.gold} />}
          </View>
          <View style={st.openTag}><T style={{ fontFamily: F.body, fontSize: 10, color: '#fff' }}>{d.palette ? OPENINGS[d.opening] : d.opening}</T></View>
          {s.design === d.id && <View style={[st.tick, { top: 8, right: 8 }]}><Feather name="check" size={13} color="#1a1408" /></View>}
        </Press>
      )} />
  );
}

function StepText({ s, set, kinds }) {
  return (
    <>
      <H t="نص الدعوة" sub="اختار نص جاهز أو اكتب نصك — الأسماء تنملي لوحدها" />
      <T v="h3" style={{ marginBottom: 10 }}>خط الأسماء</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
        {NAME_FONTS.map((nf) => {
          const sample = [s.fields.groom, s.fields.bride].filter(Boolean).join(' و ') || s.fields.business || s.fields.name || 'علي و زهراء';
          return (
            <View key={nf.id || 'auto'} style={{ width: '48.5%' }}><Option active={(s.fields.font || '') === nf.id} onPress={() => set({ fields: { ...s.fields, font: nf.id } })} style={{ alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8 }}>
              <T center numberOfLines={1} style={{ fontFamily: nf.rn || F.display, fontSize: 22 * (nf.k || 1), lineHeight: 22 * (nf.k || 1) * (nf.lh || 1.5), color: C.gold2 }}>{nf.id ? sample : '✦'}</T>
              <T v="small" center>{nf.name}</T>
            </Option></View>
          );
        })}
      </View>
      <T v="h3" style={{ marginBottom: 10 }}>الافتتاحية</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
        {(HEADERS[s.lang] || HEADERS.ar).map(([k, t]) => (
          <Option key={k} active={s.header === k} onPress={() => set({ header: k })} style={{ paddingVertical: 10, paddingHorizontal: 14, maxWidth: '100%' }}>
            <T style={{ fontFamily: F.amiri, fontSize: 14, lineHeight: 24, flexShrink: 1 }} numberOfLines={3}>{t}</T>
          </Option>
        ))}
      </View>
      {kinds.map((kind) => {
        const list = textsFor(kind, s.lang);
        const chosen = s.texts[kind] || list[0]?.id;
        const custom = s.custom[kind];
        return (
          <View key={kind} style={{ marginBottom: 26 }}>
            <T v="h2" style={{ marginBottom: 10 }}>{KINDS[kind].icon} {KINDS[kind].ar} <T v="small">({list.length} نص)</T></T>
            <View style={{ gap: 10 }}>
              {list.map((t) => (
                <Option key={t.id} active={!custom && chosen === t.id} onPress={() => set({ texts: { ...s.texts, [kind]: t.id }, custom: { ...s.custom, [kind]: '' } })}>
                  <View style={st.tone}><T style={{ fontFamily: F.bodyM, fontSize: 11, color: C.gold2 }}>{t.tone}</T></View>
                  <T style={{ fontFamily: F.amiri, fontSize: 16, lineHeight: 30, writingDirection: s.lang === 'en' ? 'ltr' : 'rtl', textAlign: s.lang === 'en' ? 'left' : 'right' }}>
                    {fill(t.body, { ...s.fields, groom: s.fields.groom || 'العريس', bride: s.fields.bride || 'العروس' })}
                  </T>
                </Option>
              ))}
            </View>
            <Field label="✍️ أو اكتب نصك الخاص" multiline value={custom || ''} onChangeText={(v) => set({ custom: { ...s.custom, [kind]: v } })} style={{ marginTop: 12 }}
              placeholder={'يتشرف {groom_father}\nبدعوتكم لحضور زفاف {groom} على {bride}'} hint={`تگدر تستخدم: ${fieldsFor(kind).map(([k]) => `{${k}}`).join(' ')}`} />
          </View>
        );
      })}
    </>
  );
}

// ── تقويم أنيق (بدون مكتبات)
const MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
function Calendar({ value, onChange }) {
  const init = value ? new Date(value + 'T12:00:00') : new Date();
  const [ym, setYm] = useState({ y: init.getFullYear(), m: init.getMonth() });
  const first = new Date(ym.y, ym.m, 1).getDay();
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const iso = (dd) => `${ym.y}-${String(ym.m + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  const today = new Date().toISOString().slice(0, 10);
  const move = (k) => setYm(({ y, m }) => { const n = m + k; return { y: y + Math.floor(n / 12), m: ((n % 12) + 12) % 12 }; });
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <Press onPress={() => move(-1)} style={st.calNav}><Feather name="chevron-right" size={20} color={C.text} /></Press>
        <T v="h3">{MONTHS[ym.m]} {ym.y}</T>
        <Press onPress={() => move(1)} style={st.calNav}><Feather name="chevron-left" size={20} color={C.text} /></Press>
      </View>
      <View style={{ flexDirection: 'row' }}>{['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'].map((d) => <T key={d} v="small" center style={{ width: `${100 / 7}%` }}>{d}</T>)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
        {cells.map((dd, i) => {
          const v = dd && iso(dd); const on = v === value; const past = v && v < today;
          return (
            <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 3 }}>
              {dd && (
                <Press onPress={() => !past && onChange(v)} style={[st.day, on && { backgroundColor: C.gold }, v === today && !on && { borderColor: C.gold, borderWidth: 1 }]}>
                  <T center style={{ fontFamily: on ? F.bodyB : F.body, color: on ? '#1a1408' : past ? C.faint : C.text }}>{dd}</T>
                </Press>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}
function TimePick({ value, onChange }) {
  const [h, m] = (value || '19:00').split(':');
  const set = (hh, mm) => onChange(`${hh}:${mm}`);
  return (
    <View>
      <T v="label" style={{ marginBottom: 8 }}>الساعة</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {Array.from({ length: 24 }, (_, i) => String((i + 9) % 24).padStart(2, '0')).map((hh) => <Chip key={hh} label={timeLabel(`${hh}:00`).replace(':00', '')} active={hh === h} onPress={() => set(hh, m)} />)}
      </ScrollView>
      <T v="label" style={{ marginVertical: 8 }}>الدقيقة</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>{['00', '15', '30', '45'].map((mm) => <Chip key={mm} label={mm} active={mm === m} onPress={() => set(h, mm)} />)}</View>
    </View>
  );
}

function StepDetails({ s, set, kinds, auds }) {
  const [pick, setPick] = useState(null); // { kind, aud, what }
  const fields = useMemo(() => { const m = new Map(); kinds.forEach((k) => fieldsFor(k).forEach(([key, l]) => m.set(key, l))); return [...m]; }, [kinds]);
  const setEv = (kind, aud, key, val) => set({ ev: { ...s.ev, [kind]: { ...(s.ev[kind] || {}), [aud]: { ...(s.ev[kind]?.[aud] || {}), [key]: val } } } });
  const ev = (kind, aud) => s.ev[kind]?.[aud] || {};
  return (
    <>
      <H t="التفاصيل" sub="الأسماء مرة وحدة — والموعد والمكان لكل مناسبة" />
      <Card>{fields.map(([k, l]) => <Field key={k} label={l} value={s.fields[k] || ''} onChangeText={(v) => set({ fields: { ...s.fields, [k]: v } })} />)}</Card>
      {kinds.map((kind) => auds.map((aud) => {
        const e = ev(kind, aud); const dp = dateParts(e.date);
        return (
          <Card key={kind + aud} style={{ marginTop: 14 }}>
            <T v="h2" style={{ marginBottom: 12 }}>{KINDS[kind].icon} {KINDS[kind].ar}{aud !== 'all' ? ` · ${AUD_LABEL[aud]}` : ''}</T>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
              <Press onPress={() => setPick({ kind, aud, what: 'date' })} style={[st.pickBtn, { flex: 1.4 }]}><Feather name="calendar" size={17} color={C.gold} /><T style={{ flex: 1 }}>{dp ? `${dp.day} ${dp.num} ${dp.month}` : 'التاريخ'}</T></Press>
              <Press onPress={() => setPick({ kind, aud, what: 'time' })} style={[st.pickBtn, { flex: 1 }]}><Feather name="clock" size={17} color={C.gold} /><T style={{ flex: 1 }}>{e.time ? timeLabel(e.time) : 'الوقت'}</T></Press>
            </View>
            <Field label="القاعة / المكان" value={e.venue || ''} onChangeText={(v) => setEv(kind, aud, 'venue', v)} placeholder="قاعة الماسة" />
            <Field label="العنوان" value={e.address || ''} onChangeText={(v) => setEv(kind, aud, 'address', v)} placeholder="بغداد — المنصور" />
            <Field label="رابط خرائط Google (اختياري)" value={e.map || ''} onChangeText={(v) => setEv(kind, aud, 'map', v)} autoCapitalize="none" textAlign="left" />
            <Field label="ملاحظة (اختياري)" value={e.note || ''} onChangeText={(v) => setEv(kind, aud, 'note', v)} placeholder="جنة الأطفال منازلهم" />
          </Card>
        );
      }))}
      <Sheet open={!!pick} onClose={() => setPick(null)} title={pick?.what === 'date' ? 'اختار التاريخ' : 'اختار الوقت'}>
        {pick?.what === 'date' && <Calendar value={ev(pick.kind, pick.aud).date} onChange={(v) => { setEv(pick.kind, pick.aud, 'date', v); haptic(); setTimeout(() => setPick(null), 180); }} />}
        {pick?.what === 'time' && <><TimePick value={ev(pick.kind, pick.aud).time} onChange={(v) => setEv(pick.kind, pick.aud, 'time', v)} /><GoldButton title="تم" onPress={() => setPick(null)} style={{ marginTop: 18 }} /></>}
      </Sheet>
    </>
  );
}

function StepExtras({ s, set }) {
  const [busy, setBusy] = useState('');
  const toast = useToast();
  const upload = async (uri, mime, kind) => {
    setBusy(kind);
    try {
      const data = await fileToDataUrl(uri, mime);
      const r = await api('/az/upload', { method: 'POST', body: { data } });
      set(kind === 'photo' ? { photo_url: r.url } : { music: r.url }); toast('تم الرفع ✅');
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(''); }
  };
  const pickPhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!r.canceled) upload(r.assets[0].uri, r.assets[0].mimeType || 'image/jpeg', 'photo');
  };
  const pickAudio = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
    if (!r.canceled) { const a = r.assets[0]; if (a.size > 8e6) return toast('الملف أكبر من 8 ميغا', 'err'); upload(a.uri, a.mimeType || 'audio/mpeg', 'music'); }
  };
  const customMusic = s.music && !MUSIC.some(([k]) => k === s.music);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [playing, setPlaying] = useState(null);
  useEffect(() => () => { try { player.pause(); } catch {} }, []);
  const listen = (k) => {
    if (playing === k && status.playing) { player.pause(); setPlaying(null); return; }
    player.replace(TRACK_ASSETS[k]); player.loop = true; player.seekTo(0); player.play(); setPlaying(k);
  };
  return (
    <>
      <H t="الإضافات" sub="كلها اختيارية" />
      <Card>
        <T v="h3" style={{ marginBottom: 12 }}>📸 صورة العرسان أو الشعار <T v="small" gold>✦</T></T>
        {s.photo_url ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Image source={{ uri: s.photo_url.startsWith('/') ? apiBase() + s.photo_url : s.photo_url }} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: C.goldSoft }} />
            <GhostButton small title="إزالة" color={C.rose} onPress={() => set({ photo_url: null })} />
          </View>
        ) : (
          <Press onPress={pickPhoto} style={st.drop}>{busy === 'photo' ? <ActivityIndicator color={C.gold} /> : <><Feather name="image" size={22} color={C.gold} /><T muted>اختار صورة</T></>}</Press>
        )}
      </Card>
      <Card style={{ marginTop: 14 }}>
        <T v="h3" style={{ marginBottom: 12 }}>🎵 الموسيقى <T v="small" gold>✦</T></T>
        <View style={{ gap: 8 }}>
          {MUSIC.map(([k, t, icon]) => (
            <Option key={k} active={s.music === k} onPress={() => set({ music: k })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
              <Feather name={icon} size={18} color={C.gold} /><T style={{ flex: 1 }}>{t}</T>
              {TRACK_ASSETS[k] && <Press onPress={() => listen(k)} style={st.playBtn}><Feather name={playing === k && status.playing ? 'pause' : 'play'} size={15} color="#1a1408" /></Press>}
            </Option>
          ))}
          <Press onPress={pickAudio} style={st.drop}>{busy === 'music' ? <ActivityIndicator color={C.gold} /> : <><Feather name="upload" size={20} color={C.gold} /><T muted>{customMusic ? '✅ زفّتك الخاصة مرفوعة — اضغط للتبديل' : 'ارفع زفّة أو صوت خاص (MP3)'}</T></>}</Press>
        </View>
        <T v="small" style={{ marginTop: 10 }}>▶︎ اسمع أي مقطع قبل ما تختاره — تسجيلات حقيقية لعازفين وأوركسترا</T>
      </Card>
      <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}><T v="h3">تأكيد الحضور</T><T v="small">الضيف يكتب «ويّاي 3» — وانت يوصلك إشعار والعداد يزيد</T></View>
        <Switch value={s.rsvp} onValueChange={(v) => set({ rsvp: v })} trackColor={{ true: C.gold, false: '#333' }} thumbColor="#fff" />
      </Card>
    </>
  );
}

function StepReview({ s, sample, premium, type, editing, onPreview }) {
  const { width } = useWindowDimensions();
  const kinds = kindsOf(s);
  return (
    <>
      <View style={{ alignItems: 'center' }}>
        <T v="display" center style={{ color: C.gold2 }}>جاهزة ✨</T>
        <Press onPress={onPreview} style={{ marginTop: 14 }}>
          <View style={{ shadowColor: C.gold, shadowOpacity: 0.4, shadowRadius: 30, elevation: 14, borderRadius: 16 }}><InviteCard inv={sample} width={Math.min(width * 0.6, 260)} /></View>
          <View style={st.playBadge}><Feather name="play" size={14} color="#1a1408" /><T style={{ fontFamily: F.bodyB, fontSize: 12, color: '#1a1408' }}>شوفها متحركة</T></View>
        </Press>
      </View>
      <Card style={{ marginTop: 30, gap: 10 }}>
        <Row k="المناسبات" v={kinds.map((k) => KINDS[k].ar).join(' + ')} />
        <Row k="الحضور" v={s.split ? 'رجال ونساء منفصلين' : 'دعوة وحدة للكل'} />
        <Row k="عدد الروابط" v={`${kinds.length * (s.split ? 2 : 1)}`} />
        <Row k="التصميم" v={designById(s.design).palette.name + ' · ' + designById(s.design).style.name} />
      </Card>
      {!editing && (
        <Card glow={premium} style={{ marginTop: 14 }}>
          {premium
            ? <><T v="h3" gold>✦ دعوة مميزة — {iqd((type?.price || 15000) + (designById(s.design).lux ? 10000 : 0))}</T><T v="small">تحفظها هسه وتفعّلها بزين كاش أو FIB من صفحة دعواتك</T></>
            : <><T v="h3" style={{ color: C.mint }}>مجانية 🎁</T><T v="small">تأكيد حضور حتى 20 ضيف — تگدر ترقيها بأي وقت</T></>}
        </Card>
      )}
    </>
  );
}
const Row = ({ k, v }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T muted>{k}</T><T style={{ fontFamily: F.bodyB, flexShrink: 1 }}>{v}</T></View>;

const st = StyleSheet.create({
  playBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', marginLeft: 26 },
  luxTabs: { flexDirection: 'row', gap: 6, padding: 5, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.06)', marginBottom: 4 },
  luxTab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 12 },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  track: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 6, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3, overflow: 'hidden' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 30 },
  option: { backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.border, borderRadius: 20, padding: 16 },
  optionOn: { borderColor: C.gold, backgroundColor: 'rgba(212,175,55,0.09)' },
  tick: { position: 'absolute', top: 10, left: 10, width: 22, height: 22, borderRadius: 11, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 34, height: 34, borderRadius: 17, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  dCard: { borderRadius: 18, overflow: 'hidden', marginBottom: 14, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#111' },
  dCardOn: { borderColor: C.gold, shadowColor: C.gold, shadowOpacity: 0.5, shadowRadius: 14, elevation: 8 },
  dFoot: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#121014' },
  openTag: { position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  tone: { alignSelf: 'flex-start', backgroundColor: C.goldSoft, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginBottom: 6 },
  calNav: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  day: { flex: 1, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  pickBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: 'rgba(255,255,255,0.04)', paddingHorizontal: 14 },
  drop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 64, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(212,175,55,0.4)' },
  playBadge: { position: 'absolute', bottom: -14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.gold, paddingHorizontal: 14, height: 30, borderRadius: 15 },
});
