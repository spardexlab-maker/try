// إرسال رمز التحقق. يدعم WhatsApp Cloud API (Meta) إن توفرت المفاتيح.
// بدون مفاتيح: يُرجع false ويُعرض الرمز في وضع التطوير فقط.
async function sendOtp(phone, code) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  if (!token || !phoneId) {
    if (process.env.NODE_ENV === 'production' && process.env.OTP_DEV !== 'true') throw Object.assign(new Error('خدمة الرسائل غير مفعلة'), { status: 503 });
    console.log(`[OTP dev] ${phone}: ${code}`);
    return false;
  }
  const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: phone, type: 'template',
      template: {
        name: process.env.WHATSAPP_OTP_TEMPLATE || 'otp_code', language: { code: 'ar' },
        components: [
          { type: 'body', parameters: [{ type: 'text', text: code }] },
          { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] },
        ],
      },
    }),
  });
  if (!res.ok) { console.error('WhatsApp OTP failed', await res.text()); throw Object.assign(new Error('تعذّر إرسال الرمز'), { status: 502 }); }
  return true;
}
module.exports = { sendOtp };
