-- حسابات «مفتوحة بالكامل»: كل دعواتها مفعّلة تلقائياً (حسابات تجربة، شركاء، هدايا)
alter table az_users add column if not exists comp integer not null default 0;
