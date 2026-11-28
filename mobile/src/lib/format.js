export const iqd = (n) => `${Math.round(Number(n) || 0).toLocaleString('en-US')} د.ع`;
export const timeAgo = (d) => {
  if (!d) return '';
  const t = new Date(String(d).includes('T') ? d : String(d).replace(' ', 'T') + 'Z').getTime();
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'الآن'; if (s < 3600) return `قبل ${Math.floor(s / 60)} د`; if (s < 86400) return `قبل ${Math.floor(s / 3600)} س`;
  return `قبل ${Math.floor(s / 86400)} يوم`;
};
export const AUD = { all: '', men: 'الرجال', women: 'النساء' };
