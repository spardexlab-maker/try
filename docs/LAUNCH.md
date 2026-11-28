# تشغيل «وصل» ونشره

## تشغيل محلي (للتجربة)
المتطلبات: Node.js 22 أو أحدث.

```bash
cd web && npm install && npm run build
```

```bash
cd ../server && npm install && npm run seed && npm start
```

افتح http://localhost:8080 — ثم «شوف النسخة التجريبية» لتدخل بحسابات جاهزة:

| الدور | الهاتف | كلمة المرور |
|---|---|---|
| صاحب مولدة | 07811111111 | 123456 |
| جابي | 07822222222 | 123456 |
| مشترك | 07833333333 | رمز OTP (يظهر بالتجربة) |
| مدير المنصة (أنت) | 07700000000 | admin123 |

الاختبارات: `cd server && npm test`

## النشر على الإنترنت
التطبيق = عملية Node وحدة + قاعدة SQLite بملف. يحتاج سيرفر عنده **قرص دائم**:
- **الأرخص والأبسط:** VPS (مثل Hetzner أو DigitalOcean، ~5$ شهرياً) + Caddy للـhttps.
- **بدون إدارة سيرفر:** Railway أو Render أو Fly.io مع Volume مربوط على `DATA_DIR`.
- ⚠️ Vercel/Netlify **ما تناسب** لأن قاعدة البيانات ملف على القرص.

خطوات VPS مختصرة:
1. ثبّت Node 22 و git، انسخ المستودع.
2. `cp server/.env.example server/.env` وعدّل: `JWT_SECRET` طويل عشوائي، `ADMIN_PHONE`, `ADMIN_PASSWORD`, `PUBLIC_URL`.
3. ابنِ الواجهة وشغّل الخادم (أوامر التشغيل المحلي أعلاه بدون `seed`)، وخليه يشتغل دائماً عبر `pm2` أو systemd.
4. Caddy: `your-domain.iq { reverse_proxy localhost:8080 }` — يجيب شهادة https تلقائياً.
5. نسخة احتياطية يومية لمجلد `server/data/` (cron + رفع لأي تخزين).

## رسائل OTP للمشتركين
بدون مفاتيح واتساب، الدخول برمز OTP يشتغل بس بوضع التطوير. للإنتاج فعّل **WhatsApp Cloud API** من Meta (قالب رسالة اسمه `otp_code` بالعربي) وحط `WHATSAPP_TOKEN` و `WHATSAPP_PHONE_ID`.
تذكيرات الديون **ما تحتاج أي API** — تفتح واتساب صاحب الخدمة برسالة جاهزة.

## التطبيق على الموبايل
الموقع **PWA**: من Chrome/Safari ← «إضافة إلى الشاشة الرئيسية» ويصير مثل التطبيق. للنشر بمتاجر Apple/Google لاحقاً: غلّف `web/dist` بـ Capacitor.
