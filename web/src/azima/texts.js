// نصوص «عزيمة» الجاهزة: 163 نص (114 عربي + 28 إنكليزي + 21 كردي سوراني) — مع متغيرات تُملأ تلقائياً

export const KINDS = {
  wedding: { ar: 'زفاف', en: 'Wedding', ku: 'زەماوەند', icon: '💍', couple: true },
  henna: { ar: 'ليلة الحنة', en: 'Henna Night', ku: 'شەوی خەنە', icon: '🌿', couple: true },
  mashya: { ar: 'المشية', en: 'Mashya', ku: 'داخوازی', icon: '🤝', couple: true },
  engagement: { ar: 'خطوبة', en: 'Engagement', ku: 'دەستگیرانی', icon: '💐', couple: true },
  opening: { ar: 'افتتاح', en: 'Grand Opening', ku: 'کردنەوە', icon: '🎊' },
  graduation: { ar: 'تخرّج', en: 'Graduation', ku: 'دەرچوون', icon: '🎓' },
  birthday: { ar: 'عيد ميلاد', en: 'Birthday', ku: 'ڕۆژی لەدایکبوون', icon: '🎂' },
  aqiqa: { ar: 'عقيقة', en: 'Aqiqa', ku: 'عەقیقە', icon: '👶' },
  other: { ar: 'مناسبة', en: 'Occasion', ku: 'بۆنە', icon: '✨' },
};

// الحقول المطلوبة لكل نوع
export const FIELDS = {
  couple: [['groom', 'اسم العريس'], ['bride', 'اسم العروس'], ['groom_father', 'والد العريس (مثلاً: الحاج علي حسين)'], ['bride_father', 'والد العروس'], ['family', 'العائلة / العشيرة'], ['host', 'الداعي (اختياري)']],
  opening: [['business', 'اسم المحل / الشركة'], ['owner', 'صاحب الدعوة / الإدارة']],
  graduation: [['name', 'اسم الخريج/ة'], ['school', 'الجامعة / الكلية'], ['host', 'الداعي']],
  birthday: [['name', 'اسم صاحب/ة العيد'], ['age', 'العمر']],
  aqiqa: [['baby', 'اسم المولود'], ['father', 'والد المولود']],
  other: [['title', 'اسم المناسبة'], ['host', 'الداعي']],
};
export const fieldsFor = (kind) => (KINDS[kind]?.couple ? FIELDS.couple : FIELDS[kind] || FIELDS.other);

export const HEADERS = {
  ar: [
    ['', 'بدون'],
    ['bism', 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'],
    ['rum21', '﴿وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً﴾'],
    ['naba8', '﴿وَخَلَقْنَاكُمْ أَزْوَاجًا﴾'],
    ['dua', 'بارك الله لهما وبارك عليهما وجمع بينهما في خير'],
    ['baraka', 'على بركة الله'],
    ['zawjain', '﴿وَمِن كُلِّ شَيْءٍ خَلَقْنَا زَوْجَيْنِ﴾'],
    ['hamd', 'الحمد لله الذي بنعمته تتم الصالحات'],
    ['salawat', 'اللهم صلِّ على محمد وآل محمد'],
    ['fath', '﴿إِنَّا فَتَحْنَا لَكَ فَتْحًا مُّبِينًا﴾'],
    ['ilm', '﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾'],
    ['mawadda', 'بالمحبة والوفاء نبدأ حياتنا'],
  ],
  en: [['', 'None'], ['together', 'Together with their families'], ['love', 'Two hearts, one love'], ['grace', 'By the grace of God'], ['save', 'Save the date']],
  ku: [['', 'هیچ'], ['bism', 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'], ['ku_love', 'بە خۆشەویستی و ڕێزەوە'], ['ku_bless', 'بە ناوی خوای گەورە و میهرەبان'], ['ku_joy', 'بە دڵێکی پڕ لە خۆشییەوە']],
};
export const headerText = (lang, id) => (HEADERS[lang] || HEADERS.ar).find(([k]) => k === id)?.[1] || '';

const T = (id, kind, lang, tone, body) => ({ id, kind, lang, tone, body });
export const TEXTS = [
  // ── زفاف (14)
  T('w1', 'wedding', 'ar', 'رسمي', 'يتشرف {groom_father}\nبدعوتكم لحضور حفل زفاف نجله\n{groom}\nعلى كريمة {bride_father}\nوذلك بمشيئة الله تعالى'),
  T('w2', 'wedding', 'ar', 'فرح', 'بقلوب ملؤها الفرح والسرور\nندعوكم لمشاركتنا فرحة زفاف\n{groom} و {bride}\nفحضوركم يزيدنا شرفاً وسعادة'),
  T('w3', 'wedding', 'ar', 'عائلي', 'على بركة الله\nتتشرف عائلة {family}\nبدعوتكم لحضور حفل زفاف ولدهم\n{groom}'),
  T('w4', 'wedding', 'ar', 'أنيق', 'يسرّنا ويشرّفنا حضوركم\nحفل زفاف\n{groom} & {bride}\nلتكتمل فرحتنا بوجودكم'),
  T('w5', 'wedding', 'ar', 'باللهجة', 'هلا بيكم!\nفرحتنا ما تكمل إلا بيكم\nتعالوا شاركونا زفة\n{groom} و {bride}\nننتظركم ❤️'),
  T('w6', 'wedding', 'ar', 'شاعري', 'وتمّ اللقاء بإذن الله\n{groom} و {bride}\nقلبان جمعهما الحب على سنة الله ورسوله\nيسعدنا حضوركم'),
  T('w7', 'wedding', 'ar', 'رسمي', 'يتشرف كلٌّ من\n{groom_father} و {bride_father}\nبدعوتكم لحضور حفل زفاف\n{groom} على {bride}'),
  T('w8', 'wedding', 'ar', 'من العرسان', 'نحن {groom} و {bride}\nقررنا نبدأ حياتنا سوية\nوفرحتنا تكمل بوجودكم'),
  T('w9', 'wedding', 'ar', 'عشائري', 'تتشرف عشيرة {family}\nبدعوة الأهل والأحبة والأصدقاء\nلحضور وليمة عرس ابنهم\n{groom}\nوالدعوة عامة'),
  T('w10', 'wedding', 'ar', 'للنساء', 'تتشرف والدة العريس وأخواته\nبدعوتكن لحضور حفل زفاف\n{groom} على {bride}\nبحضوركن تكتمل الفرحة'),
  T('w11', 'wedding', 'ar', 'أهل العروس', 'يتشرف {bride_father}\nبدعوتكم لحضور حفل زفاف كريمته\n{bride}\nعلى {groom}'),
  T('w12', 'wedding', 'ar', 'عصري قصير', 'احفظوا التاريخ\nزفاف {groom} و {bride}'),
  T('w13', 'wedding', 'ar', 'شعر', 'أهلاً بمن زاروا ونوّروا الدار\nفرحتنا بيكم يا أهل وأحباب\nزفاف {groom} و {bride}'),
  T('w14', 'wedding', 'ar', 'دعاء', 'يتشرف {host}\nبدعوتكم لحضور زفاف\n{groom} و {bride}\nسائلين المولى أن يبارك لهما ويجمع بينهما في خير'),
  // ── حنة (6)
  T('h1', 'henna', 'ar', 'نسائي', 'ليلة الحنة 🌿\nندعوكن لمشاركتنا فرحة ليلة حنة العروس\n{bride}\nبحضوركن تحلى الليلة'),
  T('h2', 'henna', 'ar', 'عائلي', 'بين الحنة والزغاريد\nتتشرف عائلة {family}\nبدعوتكن لليلة حنة ابنتهم {bride}'),
  T('h3', 'henna', 'ar', 'باللهجة', 'يا هلا بالحبايب\nليلة حنة {bride} ما تحلى بدونكم\nتعالوا نفرح سوا 💚'),
  T('h4', 'henna', 'ar', 'حنة العريس', 'تتشرف عائلة {family}\nبدعوتكم لحضور ليلة حنة ولدهم\n{groom}'),
  T('h5', 'henna', 'ar', 'مشترك', 'ليلة حلوة مثلكم\nحنة {bride} و {groom}\nننتظركم'),
  T('h6', 'henna', 'ar', 'شاعري', 'على أنغام الدفوف وريحة الحنة\nيسعدنا حضوركم ليلة حنة {bride}'),
  // ── مشية (6)
  T('m1', 'mashya', 'ar', 'رسمي', 'تتشرف عائلة {family}\nبدعوتكم لمرافقتهم في مشية ولدهم\n{groom}\nلطلب يد كريمة {bride_father}'),
  T('m2', 'mashya', 'ar', 'بركة', 'على بركة الله نمشي\nلخطبة {bride} لولدنا {groom}\nوحضوركم عزّ وسند'),
  T('m3', 'mashya', 'ar', 'باللهجة', 'يا أهل الخير\nمشيتنا لبيت {bride_father} تكمل بيكم\nتعالوا ويانا نطلب يد {bride} لـ {groom}'),
  T('m4', 'mashya', 'ar', 'من الأب', 'يتشرف {groom_father}\nبدعوتكم لمرافقته في المشية\nلطلب يد {bride} كريمة {bride_father}\nلنجله {groom}'),
  T('m5', 'mashya', 'ar', 'قصير', 'خطوة الخير تبدأ بيكم\nمشية {groom}\nنتشرف بحضوركم ومرافقتكم'),
  T('m6', 'mashya', 'ar', 'جاهة', 'جاهة ومشية\nعائلة {family} تدعوكم\nلمرافقتها في طلب يد {bride} لابنها {groom}'),
  // ── خطوبة (5)
  T('e1', 'engagement', 'ar', 'فرح', 'بفرحة كبيرة نعلن\nخطوبة {groom} و {bride}\nونتشرف بحضوركم'),
  T('e2', 'engagement', 'ar', 'رسمي', 'يتشرف {groom_father} و {bride_father}\nبدعوتكم لحفل خطوبة\n{groom} و {bride}'),
  T('e3', 'engagement', 'ar', 'باللهجة', 'صار الصدگ!\n{groom} و {bride} انخطبوا 💍\nتعالوا افرحوا ويانا'),
  T('e4', 'engagement', 'ar', 'بركة', 'قرأنا الفاتحة على بركة الله\nحفل خطوبة {groom} و {bride}\nيسعدنا حضوركم'),
  T('e5', 'engagement', 'ar', 'شاعري', 'بداية حكاية حلوة\nخطوبة {groom} و {bride}'),
  // ── افتتاح (6)
  T('o1', 'opening', 'ar', 'رسمي', 'يتشرف {owner}\nبدعوتكم لحضور حفل افتتاح\n{business}'),
  T('o2', 'opening', 'ar', 'فرح', 'بداية جديدة 🎉\nندعوكم لافتتاح {business}\nوحضوركم يسعدنا'),
  T('o3', 'opening', 'ar', 'بركة', 'على بركة الله\nنفتح أبوابنا لكم\nافتتاح {business}\nبانتظاركم'),
  T('o4', 'opening', 'ar', 'شركات', 'حياكم الله\nتتشرف إدارة {business}\nبدعوتكم لحفل الافتتاح الرسمي'),
  T('o5', 'opening', 'ar', 'باللهجة', 'فتحنا! 🎊\n{business} صار بخدمتكم\nتعالوا نتعرف عليكم يوم الافتتاح'),
  T('o6', 'opening', 'ar', 'عروض', 'يسرّ {business} دعوتكم\nلحضور حفل الافتتاح\nمع عروض خاصة للحضور'),
  // ── تخرّج (4)
  T('g1', 'graduation', 'ar', 'رسمي', 'بعد سنين من التعب والسهر\nيتشرف {host}\nبدعوتكم لحفل تخرج {name}\n{school}'),
  T('g2', 'graduation', 'ar', 'من الخريج', 'تخرّجتُ بفضل الله ثم بدعمكم 🎓\n{name}\nيسعدني حضوركم حفل تخرجي'),
  T('g3', 'graduation', 'ar', 'باللهجة', 'خلصنا وتخرجنا!\n{name} من {school}\nتعالوا شاركونا الفرحة'),
  T('g4', 'graduation', 'ar', 'قصير', 'فرحة النجاح تكتمل بكم\nحفل تخرج {name}'),
  // ── عيد ميلاد (4)
  T('b1', 'birthday', 'ar', 'أطفال', 'ندعوكم لحفلة عيد ميلاد\n{name} 🎂\nبعمر {age}'),
  T('b2', 'birthday', 'ar', 'فرح', 'شمعة جديدة 🕯️\n{name} يكمل {age} سنة\nتعالوا نحتفل سوا'),
  T('b3', 'birthday', 'ar', 'باللهجة', 'حفلة عيد ميلاد {name}\nضحك وكيك وفرحة\nننتظركم 🎈'),
  T('b4', 'birthday', 'ar', 'رسمي', 'يسعدنا حضوركم\nعيد ميلاد {name} الـ {age}'),
  // ── عقيقة (3)
  T('a1', 'aqiqa', 'ar', 'رسمي', 'رزقنا الله بمولود\n{baby}\nويتشرف {father}\nبدعوتكم لحضور عقيقته'),
  T('a2', 'aqiqa', 'ar', 'حمد', 'الحمد لله على نعمة الولد\nعقيقة {baby}\nحضوركم يسعدنا'),
  T('a3', 'aqiqa', 'ar', 'باللهجة', 'هلّ علينا {baby} بالخير\nندعوكم لوليمة العقيقة'),
  // ── أخرى (3)
  T('x1', 'other', 'ar', 'رسمي', 'يتشرف {host}\nبدعوتكم لحضور\n{title}'),
  T('x2', 'other', 'ar', 'قصير', 'يسعدنا حضوركم\n{title}'),
  T('x3', 'other', 'ar', 'باللهجة', 'تعالوا! {title}\nننتظركم'),

  // ══════════ إضافات: نصوص عربية جديدة ══════════
  // ── زفاف
  T('w15', 'wedding', 'ar', 'ملكي', 'بكل الحب والتقدير\nيتشرف {groom_father} و {bride_father}\nبدعوتكم لتشريف حفل زفاف\n{groom} و {bride}\nفي ليلة يكتمل جمالها بحضوركم'),
  T('w16', 'wedding', 'ar', 'قرآني', 'قال تعالى: ﴿وجعل بينكم مودة ورحمة﴾\nيسرّنا دعوتكم لحضور حفل زفاف\n{groom} و {bride}'),
  T('w17', 'wedding', 'ar', 'باللهجة', 'يا هلا ويا مرحبا\nعرس {groom} صار، والفرحة ما تنوصف\nلا تتأخرون علينا، مكانكم محجوز 🤍'),
  T('w18', 'wedding', 'ar', 'باللهجة', 'الليلة ليلتنا!\nزفة {groom} و {bride}\nوالهلاهل والدبكة تنتظركم\nحضوركم فرحتنا'),
  T('w19', 'wedding', 'ar', 'شاعري', 'حين يجتمع قلبان على الخير\nتزهر الحياة\nندعوكم لنشهد معاً زفاف\n{groom} و {bride}'),
  T('w20', 'wedding', 'ar', 'رسمي', 'يتشرف آل {family}\nبدعوة حضرتكم لحفل الزفاف المبارك\nلنجلهم {groom}\nعلى كريمة {bride_father}\nداعين المولى أن يجعلها ليلة مباركة'),
  T('w21', 'wedding', 'ar', 'أنيق', 'ليلة العمر\n{groom} ♡ {bride}\nبكل محبة نتشرف بحضوركم'),
  T('w22', 'wedding', 'ar', 'من العروس', 'أنا {bride}\nوأجمل ما بليلتي إنكم تكونون وياي\nحفل زفافي على {groom}\nأنتظركم بشوق 🤍'),
  T('w23', 'wedding', 'ar', 'للرجال', 'يتشرف {groom_father} وأولاده\nبدعوتكم لتناول طعام العشاء\nبمناسبة زفاف نجله {groom}\nوالدعوة عامة'),
  T('w24', 'wedding', 'ar', 'وليمة', 'تقيم عائلة {family}\nوليمة عرس ولدها {groom}\nفأهلاً وسهلاً بالضيوف الكرام\nبيتنا بيتكم'),
  T('w25', 'wedding', 'ar', 'شعر', 'يا ضيوف الفرح يا أغلى الناس\nنوّرتونا وزاد بيكم الإحساس\nزفاف {groom} و {bride}\nالله يتمم بالخير'),
  T('w26', 'wedding', 'ar', 'مختصر', 'زفاف\n{groom} & {bride}\nنتشرف بحضوركم'),
  T('w27', 'wedding', 'ar', 'دعاء', 'اللهم بارك لهما وبارك عليهما واجمع بينهما في خير\nبهذا الدعاء نفتح فرحتنا\nوندعوكم لزفاف {groom} و {bride}'),
  T('w28', 'wedding', 'ar', 'عصري', 'قصة حب بدأت… وهسه تكتمل\n{groom} و {bride}\nوين؟ وشوكت؟ كل التفاصيل جوّه 👇'),
  T('w29', 'wedding', 'ar', 'للنساء', 'سهرة نسائية بليلة عرس\n{bride}\nبين الورد والأغاني والزغاريد\nحضوركن يزيّن الليلة'),
  T('w30', 'wedding', 'ar', 'ممتن', 'لأنكم جزء من حكايتنا\nما نتخيل فرحتنا بدونكم\nزفاف {groom} و {bride}\nممتنين لحضوركم'),
  // ── حنة
  T('h7', 'henna', 'ar', 'تراثي', 'على صوت الدف والهلاهل\nنحني {bride} بحنّة الفرح\nوندعوكن تشاركونا ليلة العمر'),
  T('h8', 'henna', 'ar', 'باللهجة', 'حنّتنا الليلة!\nوالحنة ما تحلى بلا أهلها\nتعالن يا حلوات 💚'),
  T('h9', 'henna', 'ar', 'رسمي', 'تتشرف والدة العروس\nبدعوتكن لحضور ليلة حنة كريمتها\n{bride}'),
  T('h10', 'henna', 'ar', 'شاعري', 'خضّبنا الكفوف بالحنة\nوزيّنا الليلة بالشموع\nفأكملوا الزينة بحضوركم'),
  T('h11', 'henna', 'ar', 'أنيق', 'Henna Night 🌿\nليلة حنة {bride}\nلبس أخضر وفرحة ما تنوصف'),
  T('h12', 'henna', 'ar', 'من العروس', 'حبيباتي\nليلة حنتي ما تكمل بدونكن\nأنتظركن 🤍\n{bride}'),
  T('h13', 'henna', 'ar', 'عائلي', 'تتشرف عائلتا {family}\nبدعوتكم لحضور ليلة الحنة\nلـ {groom} و {bride}'),
  // ── مشية
  T('m7', 'mashya', 'ar', 'عشائري', 'تتشرف عشيرة {family}\nبدعوة الوجهاء والأهل والأصدقاء\nلمرافقتها في مشية ابنها {groom}\nإلى بيت {bride_father}\nوحضوركم عزّ لنا'),
  T('m8', 'mashya', 'ar', 'باللهجة', 'خوية/ أخوي العزيز\nباچر مشيتنا للخطبة\nوجودك ويانا يرفع راسنا\nلا تقصّر 🤝'),
  T('m9', 'mashya', 'ar', 'رسمي', 'يتشرف {groom_father}\nبدعوتكم لمرافقته\nلطلب يد كريمة السيد {bride_father}\nلولده {groom}\nسائلاً الله التوفيق'),
  T('m10', 'mashya', 'ar', 'بركة', 'بسم الله نبدأ\nوبالصلاة على النبي نخطو\nمشية {groom}\nوبكم يكتمل الخير'),
  T('m11', 'mashya', 'ar', 'نسائي', 'تتشرف والدة {groom}\nبدعوتكن لمرافقتها\nلخطبة {bride} لابنها'),
  // ── خطوبة
  T('e6', 'engagement', 'ar', 'أنيق', 'وقالت نعم 💍\n{groom} و {bride}\nحفل الخطوبة'),
  T('e7', 'engagement', 'ar', 'عائلي', 'تتشرف عائلتا\n{groom_father} و {bride_father}\nبدعوتكم لحفل خطوبة\n{groom} و {bride}'),
  T('e8', 'engagement', 'ar', 'باللهجة', 'ربعنا الحلوين\nخطوبة {groom} و {bride} صارت\nوما تحلى بدونكم 🥹💍'),
  T('e9', 'engagement', 'ar', 'شاعري', 'بدأت الحكاية بنظرة\nواكتملت بوعد\nخطوبة {groom} و {bride}'),
  T('e10', 'engagement', 'ar', 'ملكة', 'عقد قران\n{groom} و {bride}\nعلى سنة الله ورسوله\nيسعدنا حضوركم'),
  T('e11', 'engagement', 'ar', 'رسمي', 'بعون الله وتوفيقه\nيتشرف {groom_father}\nبدعوتكم لحضور عقد قران نجله {groom}\nعلى كريمة {bride_father}'),
  // ── افتتاح
  T('o7', 'opening', 'ar', 'مطعم', 'ريحة طيبة وطعم ما يتنسى 🍽️\nافتتاح {business}\nأول ضيافة علينا!'),
  T('o8', 'opening', 'ar', 'محل', 'بابنا انفتح لكم 🛍️\nافتتاح {business}\nخصومات وهدايا لأول الزوار'),
  T('o9', 'opening', 'ar', 'عيادة', 'بعون الله\nيتشرف {owner}\nبدعوتكم لحضور افتتاح\n{business}\nفي خدمتكم دائماً'),
  T('o10', 'opening', 'ar', 'كافيه', 'قهوة جديدة بالمدينة ☕\n{business}\nتعالوا نشرب أول فنجان سوا'),
  T('o11', 'opening', 'ar', 'شركات', 'يسر مجلس إدارة {business}\nدعوتكم لحضور حفل الافتتاح الرسمي\nبحضور نخبة من الشركاء والضيوف'),
  T('o12', 'opening', 'ar', 'صالون', 'إطلالتك تبدأ من هنا ✨\nافتتاح {business}\nبانتظاركم'),
  T('o13', 'opening', 'ar', 'دعاء', 'اللهم اجعله فاتحة خير ورزق\nافتتاح {business}\nحضوركم بركة'),
  T('o14', 'opening', 'ar', 'معرض', 'يتشرف {owner}\nبدعوتكم لافتتاح معرض\n{business}'),
  // ── تخرّج
  T('g5', 'graduation', 'ar', 'شاعري', 'من حبر الليالي وتعب السنين\nولدت فرحتنا\nحفل تخرج {name}\n{school}'),
  T('g6', 'graduation', 'ar', 'طبيب', 'يا هلا بالدكتور/ة {name} 🩺\nخلصت السنين الطويلة\nتعالوا نحتفل'),
  T('g7', 'graduation', 'ar', 'عائلي', 'تتشرف عائلة {name}\nبدعوتكم لمشاركتها فرحة تخرّج ابنها/ابنتها\nمن {school}'),
  T('g8', 'graduation', 'ar', 'شكر', 'لكل من دعمني وآمن بيّ\nشكراً… وهاي فرحتنا سوا 🎓\n{name}'),
  T('g9', 'graduation', 'ar', 'رسمي', 'يسرّنا دعوتكم لحضور حفل تخرّج\n{name}\n{school}\nفحضوركم يكمّل فرحتنا'),
  // ── عيد ميلاد
  T('b5', 'birthday', 'ar', 'أطفال', 'بالونات وكيك وألعاب 🎈\n{name} صار عمره {age}!\nتعالوا نلعب ونحتفل'),
  T('b6', 'birthday', 'ar', 'أنيق', 'سنة جديدة من الضحكات\n{name} · {age}\nيسعدنا وجودكم'),
  T('b7', 'birthday', 'ar', 'مفاجأة', 'شششش 🤫 حفلة مفاجئة!\nعيد ميلاد {name}\nلا تكلون له/لها!'),
  T('b8', 'birthday', 'ar', 'أول سنة', 'أول شمعة بعمر {name} 🕯️\nسنة كاملة من الفرح\nتعالوا نحتفل بأول عيد ميلاد'),
  T('b9', 'birthday', 'ar', 'باللهجة', 'عيد ميلاد {name}\nوالكيكة جاهزة والأغاني شغالة\nبس ناقصتنا أنتم 🎂'),
  // ── عقيقة
  T('a4', 'aqiqa', 'ar', 'دعاء', 'اللهم اجعله من الصالحين وقرة عين لوالديه\nعقيقة المولود {baby}\nيتشرف {father} بدعوتكم'),
  T('a5', 'aqiqa', 'ar', 'بنت', 'أهلاً بالأميرة الصغيرة 🎀\n{baby}\nندعوكم لوليمة عقيقتها'),
  T('a6', 'aqiqa', 'ar', 'ولد', 'هلّ البطل الصغير 💙\n{baby}\nوالعقيقة على شرفكم'),
  T('a7', 'aqiqa', 'ar', 'رسمي', 'بمناسبة قدوم المولود المبارك {baby}\nيتشرف والده {father}\nبدعوتكم لتناول طعام الغداء'),
  // ── مناسبات أخرى
  T('x4', 'other', 'ar', 'عزيمة', 'عزيمة على شرفكم\n{title}\nبيتنا بيتكم'),
  T('x5', 'other', 'ar', 'رمضاني', 'رمضان كريم 🌙\nيتشرف {host}\nبدعوتكم لمائدة الإفطار'),
  T('x6', 'other', 'ar', 'عيد', 'عيدكم مبارك 🎉\nندعوكم لمشاركتنا فرحة العيد\n{title}'),
  T('x7', 'other', 'ar', 'منزل جديد', 'بيت جديد وبداية جديدة 🏡\nيتشرف {host}\nبدعوتكم لتبريك المنزل'),
  T('x8', 'other', 'ar', 'حج', 'حج مبرور وسعي مشكور 🕋\nيتشرف {host}\nبدعوتكم لمناسبة {title}'),
  T('x9', 'other', 'ar', 'مولد', 'بمناسبة {title}\nيتشرف {host}\nبدعوتكم للحضور والمشاركة'),
  T('x10', 'other', 'ar', 'تكريم', 'تقديراً وعرفاناً\nيسرّنا دعوتكم لحفل {title}'),

  // ── English (10)
  T('en_w1', 'wedding', 'en', 'Formal', '{groom_father}\nrequests the pleasure of your company\nat the wedding of his son\n{groom}\nto {bride}'),
  T('en_w2', 'wedding', 'en', 'Romantic', 'Together with their families\n{groom} & {bride}\ninvite you to celebrate their wedding'),
  T('en_w3', 'wedding', 'en', 'Modern', 'Save the date\n{groom} & {bride}\nare getting married!'),
  T('en_h1', 'henna', 'en', 'Henna', 'Join us for a magical henna night\ncelebrating {bride}'),
  T('en_e1', 'engagement', 'en', 'Engagement', 'She said yes! 💍\nJoin us to celebrate the engagement of\n{groom} & {bride}'),
  T('en_o1', 'opening', 'en', 'Formal', '{owner}\ncordially invites you to the grand opening of\n{business}'),
  T('en_o2', 'opening', 'en', 'Fun', 'We are open! 🎉\nCome celebrate the launch of\n{business}'),
  T('en_g1', 'graduation', 'en', 'Graduation', 'Join us in celebrating the graduation of\n{name}\n{school}'),
  T('en_b1', 'birthday', 'en', 'Birthday', 'You are invited to\n{name}\'s birthday party! 🎂\nTurning {age}'),
  T('en_x1', 'other', 'en', 'General', '{host}\ninvites you to\n{title}'),

  T('en_w4', 'wedding', 'en', 'Classic', 'With joyful hearts\n{groom_father} & {bride_father}\nrequest the honour of your presence\nat the marriage of their children\n{groom} & {bride}'),
  T('en_w5', 'wedding', 'en', 'Romantic', 'Two souls, one heart\n{groom} & {bride}\nwould love for you to share in their joy'),
  T('en_w6', 'wedding', 'en', 'Elegant', 'Please join us\nfor an evening of love, laughter and happily ever after\n{groom} & {bride}'),
  T('en_w7', 'wedding', 'en', 'Faith', 'By the grace of God\n{groom} & {bride}\ninvite you to celebrate their union'),
  T('en_w8', 'wedding', 'en', 'Short', '{groom} & {bride}\nare tying the knot\nand you are invited'),
  T('en_h2', 'henna', 'en', 'Ladies', 'Ladies, it is henna time 🌿\nCelebrate {bride} with music, colour and love'),
  T('en_m1', 'mashya', 'en', 'Traditional', 'The family of {groom}\nkindly invites you to accompany them\nto ask for the hand of {bride}'),
  T('en_e2', 'engagement', 'en', 'Classic', 'Together with their families\n{groom} & {bride}\ninvite you to their engagement celebration'),
  T('en_e3', 'engagement', 'en', 'Nikah', 'You are warmly invited to the Nikah of\n{groom} & {bride}'),
  T('en_o3', 'opening', 'en', 'Business', 'The management of {business}\nrequests the pleasure of your company\nat our official launch'),
  T('en_o4', 'opening', 'en', 'Cafe', 'Fresh coffee, new place ☕\nJoin us for the opening of\n{business}'),
  T('en_g2', 'graduation', 'en', 'Proud', 'The tassel was worth the hassle 🎓\nCelebrate with us\n{name}'),
  T('en_g3', 'graduation', 'en', 'Formal', 'Please join us in honouring\n{name}\nGraduate of {school}'),
  T('en_b2', 'birthday', 'en', 'Kids', 'Balloons, cake and lots of fun! 🎈\n{name} is turning {age}'),
  T('en_b3', 'birthday', 'en', 'Elegant', 'Cheers to {age} years\nJoin us in celebrating {name}'),
  T('en_a1', 'aqiqa', 'en', 'Aqiqa', 'With gratitude to God\nwe welcome our little one {baby}\nand invite you to the Aqiqa celebration'),
  T('en_x2', 'other', 'en', 'Iftar', 'Ramadan Kareem 🌙\n{host}\ninvites you to an Iftar gathering'),
  T('en_x3', 'other', 'en', 'Housewarming', 'New home, new memories 🏡\nJoin us for {title}'),

  // ── کوردی سۆرانی (8)
  T('ku_w1', 'wedding', 'ku', 'فەرمی', '{groom_father}\nشانازی دەکات بە بانگهێشتکردنتان بۆ ئاهەنگی زەماوەندی کوڕەکەی\n{groom}'),
  T('ku_w2', 'wedding', 'ku', 'خۆشی', 'بە شانازییەوە بانگهێشتتان دەکەین بۆ ئاهەنگی هاوسەرگیریی\n{groom} و {bride}\nئامادەبوونتان دڵخۆشمان دەکات'),
  T('ku_w3', 'wedding', 'ku', 'خۆشەویستی', 'خۆشەویستان، بەبێ ئێوە خۆشیمان تەواو نابێت\nزەماوەندی {groom} و {bride}'),
  T('ku_h1', 'henna', 'ku', 'خەنە', 'شەوی خەنەی {bride}\nبە ئامادەبوونتان شەوەکەمان ڕازاوە دەبێت'),
  T('ku_e1', 'engagement', 'ku', 'دەستگیرانی', 'ئاهەنگی دەستگیرانی\n{groom} و {bride}\nچاوەڕوانتانین'),
  T('ku_o1', 'opening', 'ku', 'کردنەوە', 'بە شانازییەوە بانگهێشتتان دەکەین بۆ ئاهەنگی کردنەوەی\n{business}'),
  T('ku_b1', 'birthday', 'ku', 'ڕۆژی لەدایکبوون', 'ئاهەنگی ڕۆژی لەدایکبوونی {name}\nچاوەڕوانتانین 🎂'),
  T('ku_x1', 'other', 'ku', 'گشتی', 'بانگهێشتتان دەکەین بۆ\n{title}'),

  T('ku_w4', 'wedding', 'ku', 'فەرمی', 'بنەماڵەی {family}\nبە شانازییەوە بانگهێشتتان دەکات بۆ ئاهەنگی زەماوەندی\n{groom} و {bride}'),
  T('ku_w5', 'wedding', 'ku', 'دوعا', 'خوایە پیرۆزی بکە و بە خێریان بگەیەنە\nزەماوەندی {groom} و {bride}\nئامادەبوونتان شانازیمانە'),
  T('ku_w6', 'wedding', 'ku', 'کورت', 'زەماوەند\n{groom} ♡ {bride}\nچاوەڕوانتانین'),
  T('ku_w7', 'wedding', 'ku', 'خۆشی', 'شەوی تەمەن\nبە دەف و هەڵپەڕکێ\nبەبێ ئێوە تەواو نابێت\n{groom} و {bride}'),
  T('ku_h2', 'henna', 'ku', 'ئافرەتان', 'خوشکانی ئازیز\nشەوی خەنەی {bride}\nبە ئامادەبوونتان ڕازاوە دەبێت 💚'),
  T('ku_m1', 'mashya', 'ku', 'داخوازی', 'بنەماڵەی {family}\nبانگهێشتتان دەکات بۆ هاوڕێیەتیکردنیان\nلە داخوازیی {bride} بۆ کوڕەکەیان {groom}'),
  T('ku_e2', 'engagement', 'ku', 'مارەبڕین', 'بە یارمەتیی خوا\nمارەبڕینی {groom} و {bride}\nبانگهێشتتان دەکەین'),
  T('ku_o2', 'opening', 'ku', 'بازرگانی', 'بەڕێوەبەرایەتیی {business}\nبە شانازییەوە بانگهێشتتان دەکات\nبۆ ئاهەنگی کردنەوەی فەرمی'),
  T('ku_o3', 'opening', 'ku', 'خۆشی', 'دەرگاکانمان بۆ ئێوە کرایەوە 🎉\nکردنەوەی {business}\nچاوەڕوانتانین'),
  T('ku_g1', 'graduation', 'ku', 'دەرچوون', 'ئاهەنگی دەرچوونی\n{name}\n{school}\nبە ئامادەبوونتان خۆشحاڵمان دەکەن'),
  T('ku_b2', 'birthday', 'ku', 'منداڵان', 'بالۆن و کێک و یاری 🎈\n{name} تەمەنی بوو بە {age}\nوەرن با پێکەوە ئاهەنگ بگێڕین'),
  T('ku_a1', 'aqiqa', 'ku', 'عەقیقە', 'سوپاس بۆ خوا بۆ بەخششی منداڵ\nعەقیقەی {baby}\nبانگهێشتتان دەکەین'),
  T('ku_x2', 'other', 'ku', 'ڕەمەزان', 'ڕەمەزانتان پیرۆز 🌙\n{host}\nبانگهێشتتان دەکات بۆ سفرەی بەربانگ'),
];

export const textsFor = (kind, lang) => {
  const exact = TEXTS.filter((t) => t.kind === kind && t.lang === lang);
  if (exact.length) return exact;
  // مثلاً «المشية» بالإنكليزي: نستخدم نصوص الزفاف أو العامة
  const fallback = KINDS[kind]?.couple ? 'wedding' : 'other';
  return TEXTS.filter((t) => t.kind === fallback && t.lang === lang);
};

export const fill = (body, fields) => body.replace(/\{(\w+)\}/g, (_, k) => (fields?.[k] || '').trim() || '…');

// النص النهائي لدعوة
export const invitationText = (inv) => {
  if (inv.custom_text) return fill(inv.custom_text, inv.fields);
  const t = TEXTS.find((x) => x.id === inv.text_id) || textsFor(inv.kind, inv.lang)[0];
  return t ? fill(t.body, inv.fields) : '';
};

// الأسماء الكبيرة اللي تظهر بخط مميز
export const headline = (inv) => {
  const f = inv.fields || {};
  if (KINDS[inv.kind]?.couple && (f.groom || f.bride)) return [f.groom, f.bride].filter(Boolean).join(inv.lang === 'en' ? ' & ' : ' 💍 ');
  return f.business || f.name || f.baby || f.title || '';
};

// ── واجهة الدعوة بثلاث لغات
export const UI = {
  ar: { open: 'اضغط لفتح الدعوة', date: 'الموعد', place: 'المكان', map: 'وديني للمكان', days: 'يوم', hours: 'ساعة', minutes: 'دقيقة', seconds: 'ثانية', rsvp: 'تأكيد الحضور', name: 'اسمك', count: 'عدد الحضور', yes: 'أكيد جاي 🤍', no: 'أعتذر', msg: 'رسالة تهنئة (اختياري)', send: 'أرسل', thanks: 'شكراً! وصل تأكيدك 🤍', calendar: 'أضف للتقويم', share: 'مشاركة', print: 'طباعة', men: 'دعوة الرجال', women: 'دعوة النساء', at: 'الساعة', soon: 'المناسبة اليوم! 🎉', past: 'انتهت المناسبة — شكراً لحضوركم', made: 'سوّي دعوتك بـ عزيمة', also: 'مناسبات ثانية بنفس الباقة', locked: 'هذي الدعوة بانتظار التفعيل من صاحبها', full: 'وصلت الدعوة حد التأكيدات — تواصل مع صاحب الدعوة' },
  en: { open: 'Tap to open', date: 'When', place: 'Where', map: 'Get directions', days: 'days', hours: 'hours', minutes: 'min', seconds: 'sec', rsvp: 'RSVP', name: 'Your name', count: 'Guests', yes: 'Joyfully accept 🤍', no: 'Regretfully decline', msg: 'Message (optional)', send: 'Send', thanks: 'Thank you! RSVP received 🤍', calendar: 'Add to calendar', share: 'Share', print: 'Print', men: "Men's invitation", women: "Women's invitation", at: 'at', soon: 'Today is the day! 🎉', past: 'Thank you for celebrating with us', made: 'Made with Azima', also: 'Other events', locked: 'This invitation is awaiting activation', full: 'RSVP limit reached — contact the host' },
  ku: { open: 'کرتە بکە بۆ کردنەوە', date: 'کات', place: 'شوێن', map: 'ڕێنمایی شوێن', days: 'ڕۆژ', hours: 'کاتژمێر', minutes: 'خولەک', seconds: 'چرکە', rsvp: 'دڵنیاکردنەوەی ئامادەبوون', name: 'ناوت', count: 'ژمارەی میوان', yes: 'بە دڵنیاییەوە دێم 🤍', no: 'داوای لێبوردن دەکەم', msg: 'پەیامی پیرۆزبایی (ئارەزوومەندانە)', send: 'ناردن', thanks: 'سوپاس! وەڵامەکەت گەیشت 🤍', calendar: 'زیادکردن بۆ ساڵنامە', share: 'هاوبەشکردن', print: 'چاپکردن', men: 'بانگهێشتی پیاوان', women: 'بانگهێشتی ئافرەتان', at: 'کاتژمێر', soon: 'ئەمڕۆ ڕۆژی ئاهەنگە! 🎉', past: 'سوپاس بۆ ئامادەبوونتان', made: 'بە عەزیمە دروستکراوە', also: 'بۆنەکانی تر', locked: 'ئەم بانگهێشتە چاوەڕوانی چالاککردنە', full: 'سنووری وەڵامەکان پڕبووە' },
};

const MONTHS = {
  ar: ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'],
  ku: ['کانوونی دووەم', 'شوبات', 'ئازار', 'نیسان', 'ئایار', 'حوزەیران', 'تەممووز', 'ئاب', 'ئەیلوول', 'تشرینی یەکەم', 'تشرینی دووەم', 'کانوونی یەکەم'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const DAYS = {
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  ku: ['یەکشەممە', 'دووشەممە', 'سێشەممە', 'چوارشەممە', 'پێنجشەممە', 'هەینی', 'شەممە'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
export function dateParts(date, lang = 'ar') {
  if (!date) return null;
  const d = new Date(date + 'T12:00:00');
  if (isNaN(d)) return null;
  return { day: DAYS[lang][d.getDay()], num: d.getDate(), month: MONTHS[lang][d.getMonth()], year: d.getFullYear() };
}
export function timeLabel(time, lang = 'ar') {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const h12 = ((h + 11) % 12) + 1;
  const suffix = lang === 'en' ? (h < 12 ? 'AM' : 'PM') : lang === 'ku' ? (h < 12 ? 'بەیانی' : h < 17 ? 'دوای نیوەڕۆ' : 'ئێوارە') : (h < 12 ? 'صباحاً' : h < 17 ? 'ظهراً' : 'مساءً');
  return `${h12}:${String(m || 0).padStart(2, '0')} ${suffix}`;
}
