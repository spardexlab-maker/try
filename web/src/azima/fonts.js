// خطوط الأسماء بالدعوة — يختارها صاحب الدعوة (تُخزن بـ fields.font)
// css: للويب · rn: اسم الخط بتطبيق الهاتف · k: معامل الحجم · lh: ارتفاع السطر
export const NAME_FONTS = [
  { id: '', name: 'حسب التصميم', sample: 'تلقائي' },
  { id: 'ruqaa', name: 'رقعة', css: '"Aref Ruqaa", serif', rn: 'ArefRuqaa_700Bold', k: 1, lh: 1.35 },
  { id: 'naskh', name: 'نسخ', css: '"Amiri", serif', rn: 'Amiri_700Bold', k: 1, lh: 1.5 },
  { id: 'classic', name: 'نسخ كلاسيكي', css: '"Scheherazade New", serif', rn: 'ScheherazadeNew_700Bold', k: 1.05, lh: 1.45 },
  { id: 'diwani', name: 'ديواني', css: '"Vibes", serif', rn: 'Vibes_400Regular', k: 1.1, lh: 1.5 },
  { id: 'nastaliq', name: 'نستعليق', css: '"Noto Nastaliq Urdu", serif', rn: 'NotoNastaliqUrdu_700Bold', k: 0.78, lh: 2.1 },
  { id: 'kufi', name: 'كوفي', css: '"Reem Kufi", sans-serif', rn: 'ReemKufi_600SemiBold', k: 0.95, lh: 1.4 },
  { id: 'modern', name: 'عصري', css: '"Readex Pro", sans-serif', rn: 'ReadexPro_700Bold', k: 0.85, lh: 1.4 },
  { id: 'messiri', name: 'مسيري', css: '"El Messiri", sans-serif', rn: 'ElMessiri_600SemiBold', k: 0.95, lh: 1.4 },
  { id: 'bold', name: 'عريض', css: '"Lalezar", sans-serif', rn: 'Lalezar_400Regular', k: 1, lh: 1.35 },
  { id: 'deco', name: 'زخرفي', css: '"Rakkas", serif', rn: 'Rakkas_400Regular', k: 1, lh: 1.35 },
  { id: 'kids', name: 'أطفال', css: '"Marhey", sans-serif', rn: 'Marhey_600SemiBold', k: 0.9, lh: 1.4 },
];
export const nameFont = (id) => NAME_FONTS.find((f) => f.id === id && f.id) || null;
