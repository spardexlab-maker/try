// الخطط والأسعار (بالدينار العراقي) — عدّلها حسب السوق
const PLANS = {
  trial:    { name: 'تجربة مجانية', price: 0,      maxSubscribers: 150,    collectors: true,  days: 30 },
  basic:    { name: 'أساسي',        price: 25000,  maxSubscribers: 250,    collectors: false },
  pro:      { name: 'احترافي',      price: 50000,  maxSubscribers: 1000,   collectors: true  },
  business: { name: 'مؤسسات',       price: 100000, maxSubscribers: 100000, collectors: true  },
  expired:  { name: 'منتهي',        price: 0,      maxSubscribers: 0,      collectors: false, expired: true },
};
const KINDS = {
  generator:   { name: 'مولدة أهلية',     unit: 'أمبير',  icon: 'zap' },
  internet:    { name: 'وكيل إنترنت',     unit: 'اشتراك', icon: 'wifi' },
  school_line: { name: 'خط طلاب',         unit: 'طالب',   icon: 'bus' },
  water:       { name: 'ماء RO',          unit: 'شهر',    icon: 'droplet' },
  gym:         { name: 'نادي رياضي',      unit: 'شهر',    icon: 'dumbbell' },
  school:      { name: 'روضة / مدرسة أهلية', unit: 'طالب', icon: 'school' },
  other:       { name: 'خدمة شهرية أخرى', unit: 'اشتراك', icon: 'box' },
};
const GOVERNORATES = ['بغداد','البصرة','نينوى','أربيل','النجف','كربلاء','بابل','ذي قار','الأنبار','ديالى','كركوك','صلاح الدين','واسط','ميسان','الديوانية','المثنى','السليمانية','دهوك','حلبجة'];
// خطط «دوري» للعيادات
const CLINIC_PLANS = {
  trial:   { name: 'تجربة مجانية', price: 0,     secretaries: 2,  online: true,  days: 30 },
  basic:   { name: 'عيادة',        price: 30000, secretaries: 1,  online: false },
  pro:     { name: 'عيادة برو',    price: 50000, secretaries: 5,  online: true  },
  center:  { name: 'مجمّع طبي',    price: 120000, secretaries: 20, online: true },
  expired: { name: 'منتهي',        price: 0,     secretaries: 0,  online: false, expired: true },
};
const SPECIALTIES = ['طب عام','باطنية','أطفال','نسائية وتوليد','أسنان','عيون','أنف وأذن وحنجرة','جلدية','عظام وكسور','قلبية','جملة عصبية','نفسية','مسالك بولية','جراحة عامة','تغذية','علاج طبيعي','مختبر تحليلات','أشعة وسونار'];
module.exports = { PLANS, KINDS, GOVERNORATES, CLINIC_PLANS, SPECIALTIES };
