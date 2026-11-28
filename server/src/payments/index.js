// بوابات الدفع العراقية: زين كاش، المصرف العراقي الأول (FIB)، ووضع تجريبي (mock)
// كل بوابة تُرجع { externalId, redirectUrl, extra } عند الإنشاء
const jwt = require('jsonwebtoken');

const BASE_URL = () => process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 8080}`;

// ───────────── ZainCash ─────────────
// يتبع التكامل الموثّق (JWT HS256 → /transaction/init → /transaction/pay → redirect?token=)
// الوثائق الرسمية: https://docs.zaincash.iq  (توجد نسخة v2 أحدث — راجع docs/PAYMENTS.md)
const zaincash = {
  enabled: () => !!(process.env.ZAINCASH_MERCHANT_ID && process.env.ZAINCASH_SECRET && process.env.ZAINCASH_MSISDN),
  host: () => (process.env.ZAINCASH_ENV === 'live' ? 'https://api.zaincash.iq' : 'https://test.zaincash.iq'),
  async create({ amount, orderId, description }) {
    const now = Math.floor(Date.now() / 1000);
    const token = jwt.sign({
      amount,
      serviceType: description || 'Wasl subscription',
      msisdn: process.env.ZAINCASH_MSISDN,
      orderId: String(orderId),
      redirectUrl: `${BASE_URL()}/api/pay/zaincash/return`,
      iat: now,
      exp: now + 60 * 60 * 4,
    }, process.env.ZAINCASH_SECRET, { algorithm: 'HS256' });

    const body = new URLSearchParams({ token, merchantId: process.env.ZAINCASH_MERCHANT_ID, lang: 'ar' });
    const res = await fetch(`${this.host()}/transaction/init`, { method: 'POST', body });
    const data = await res.json();
    if (!data.id) throw new Error('ZainCash init failed: ' + JSON.stringify(data).slice(0, 200));
    return { externalId: data.id, redirectUrl: `${this.host()}/transaction/pay?id=${data.id}` };
  },
  // يتحقق من التوكن العائد ويُرجع { orderId, ok }
  verifyReturn(token) {
    const p = jwt.verify(token, process.env.ZAINCASH_SECRET, { algorithms: ['HS256'] });
    return { orderId: p.orderid || p.orderId, ok: p.status === 'success', externalId: p.id, raw: p };
  },
};

// ───────────── FIB — First Iraqi Bank ─────────────
// https://fib.iq/developers/web-payment
let fibToken = { value: null, exp: 0 };
const fib = {
  enabled: () => !!(process.env.FIB_CLIENT_ID && process.env.FIB_CLIENT_SECRET),
  host: () => process.env.FIB_BASE_URL || 'https://fib.stage.fib.iq',
  async token() {
    if (fibToken.value && Date.now() < fibToken.exp) return fibToken.value;
    const res = await fetch(`${this.host()}/auth/realms/fib-online-shop/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: process.env.FIB_CLIENT_ID,
        client_secret: process.env.FIB_CLIENT_SECRET,
      }),
    });
    const data = await res.json();
    if (!data.access_token) throw new Error('FIB auth failed');
    fibToken = { value: data.access_token, exp: Date.now() + (data.expires_in - 30) * 1000 };
    return fibToken.value;
  },
  async create({ amount, orderId, description }) {
    const res = await fetch(`${this.host()}/protected/v1/payments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await this.token()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        monetaryValue: { amount: String(amount), currency: 'IQD' },
        statusCallbackUrl: `${BASE_URL()}/api/pay/fib/callback?order=${orderId}`,
        description: (description || 'Wasl').slice(0, 50),
      }),
    });
    const d = await res.json();
    if (!d.paymentId) throw new Error('FIB create failed');
    return {
      externalId: d.paymentId,
      redirectUrl: d.personalAppLink,
      extra: { qrCode: d.qrCode, readableCode: d.readableCode, validUntil: d.validUntil },
    };
  },
  async status(paymentId) {
    const res = await fetch(`${this.host()}/protected/v1/payments/${paymentId}/status`, {
      headers: { Authorization: `Bearer ${await this.token()}` },
    });
    const d = await res.json();
    return d.status; // PAID | UNPAID | DECLINED
  },
};

// ───────────── Mock (للتجربة والعرض بدون حسابات تاجر) ─────────────
const mock = {
  // مفعّل افتراضياً بالتطوير فقط — لا تفعّله بالإنتاج (أي شخص يكدر يأكد دفعة وهمية)
  enabled: () => (process.env.ENABLE_MOCK_PAY ? process.env.ENABLE_MOCK_PAY === 'true' : process.env.NODE_ENV !== 'production'),
  async create({ orderId }) {
    return { externalId: `MOCK-${orderId}`, redirectUrl: `/pay/mock/${orderId}` };
  },
};

const gateways = { zaincash, fib, mock };

function available() {
  return Object.entries(gateways).filter(([, g]) => g.enabled()).map(([k]) => k);
}

// عمولة المنصة على الدفع الإلكتروني (افتراضياً 1% بحد أعلى 1000 دينار)
function platformFee(amount) {
  const pct = Number(process.env.FEE_PERCENT || 1);
  const cap = Number(process.env.FEE_CAP || 1000);
  return Math.min(cap, Math.round((amount * pct) / 100 / 250) * 250);
}

module.exports = { gateways, available, platformFee };
