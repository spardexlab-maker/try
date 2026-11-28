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
  other:       { name: 'خدمة شهرية أخرى', unit: 'اشتراك', icon: 'box' },
};
const GOVERNORATES = ['بغداد','البصرة','نينوى','أربيل','النجف','كربلاء','بابل','ذي قار','الأنبار','ديالى','كركوك','صلاح الدين','واسط','ميسان','الديوانية','المثنى','السليمانية','دهوك','حلبجة'];
module.exports = { PLANS, KINDS, GOVERNORATES };
