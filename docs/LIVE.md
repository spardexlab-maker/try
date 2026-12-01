# «عزيمة» — النسخة الحيّة

| | الرابط |
|---|---|
| موقع الزبائن | https://azima-iq.vercel.app/azima |
| حساب الزبون | https://azima-iq.vercel.app/azima/login |
| لوحة الإدارة | https://azima-iq.vercel.app/azima/admin |
| دعوة تجريبية | https://azima-iq.vercel.app/inv/demo-wedding |
| تطبيق أندرويد | `releases/` بهذا الفرع |

## كيف مركّب
- **الاستضافة:** Vercel، مشروع `azima-iq` (منطقة سنغافورة sin1، قريبة من قاعدة البيانات).
  `vercel.json` يبني الواجهة (`web/dist`) ويشغّل خادم Express كدالة (`api/index.js`).
- **قاعدة البيانات والتخزين:** Supabase، مشروع `party`.
  الخادم يتصل عبر HTTPS بالمفتاح السري ودالة `az_sql` المحصورة بـ service_role (`supabase/migrations/0004_email_rpc.sql`)، فما يحتاج كلمة سر قاعدة البيانات.
- **متغيرات البيئة على Vercel:** `SUPABASE_URL`، `SUPABASE_SERVICE_ROLE_KEY` (حساس)، `JWT_SECRET` (حساس)، `DATA_DIR=/tmp/data`، `ENABLE_MOCK_PAY=false`، `AZIMA_ADMIN_PHONE`.
- **الحسابات الجاهزة:** أُنشئت بـ `server/src/seed-live.js` (حساب مدير `admin@azima.app` / `07700000000` وحساب تجربة `demo@azima.app` / `07877777777` بباقة عرس جاهزة). كلمات السر تنعطى لصاحب المشروع بس، ومو محفوظة بالمستودع.
- **التسجيل:** برقم هاتف عراقي أو إيميل.
- **الدفع:** الدفع التجريبي مطفي بالإنتاج. لحد ما تتفعّل زين كاش أو FIB، التفعيل يدوي من لوحة الإدارة.

## النشر
الفرع مو الفرع الرئيسي، فالنشر للإنتاج يصير يدوياً (Vercel ← Deploy) أو بدمج الفرع بـ main.
