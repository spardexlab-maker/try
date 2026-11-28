export const iqd = (n) => { const v = Math.round(Number(n) || 0); return `${v < 0 ? '\u200E-' : ''}${Math.abs(v).toLocaleString('en-US')} د.ع`; };
export const num = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
const MONTHS = ['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
export const monthName = (period) => { if (!period) return ''; const [y, m] = period.split('-'); return `${MONTHS[Number(m) - 1]} ${y}`; };
export const shortMonth = (period) => MONTHS[Number(period.split('-')[1]) - 1];
export const currentPeriod = () => new Date().toISOString().slice(0, 7);
export const localPhone = (p) => (p ? '0' + String(p).replace(/^964/, '') : '');
export const timeAgo = (d) => {
  const s = (Date.now() - new Date(d.replace(' ', 'T') + (d.includes('Z') ? '' : 'Z'))) / 1000;
  if (s < 60) return 'الآن'; if (s < 3600) return `قبل ${Math.floor(s / 60)} د`; if (s < 86400) return `قبل ${Math.floor(s / 3600)} س`;
  return `قبل ${Math.floor(s / 86400)} يوم`;
};
export const STATUS = {
  paid: { t: 'مدفوع', c: 'bg-mint-400/15 text-mint-300' },
  partial: { t: 'جزئي', c: 'bg-volt-400/15 text-volt-300' },
  unpaid: { t: 'غير مدفوع', c: 'bg-rose-400/15 text-rose-300' },
};
export const METHOD = { cash: 'نقدي', zaincash: 'زين كاش', fib: 'FIB', qi: 'كي كارد', mock: 'تجريبي' };
