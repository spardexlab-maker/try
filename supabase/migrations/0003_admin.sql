-- لوحة إدارة المنصة: أدوار المستخدمين + إعدادات قابلة للتعديل (الأسعار والحدود)
alter table az_users add column if not exists role text not null default 'host';
alter table az_payments add column if not exists note text;
create table if not exists az_settings (key text primary key, value text not null);
alter table az_settings enable row level security;
