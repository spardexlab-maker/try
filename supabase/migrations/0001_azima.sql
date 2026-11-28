-- «عزيمة» — مخطط PostgreSQL لـ Supabase
-- التطبيق يتصل عبر خادم Node (service role)، لذلك RLS مفعّل بدون سياسات عامة = لا وصول مباشر من المتصفح.

create table if not exists az_users (
  id bigserial primary key,
  phone text unique not null,
  name text not null,
  password_hash text not null,
  created_at timestamptz default now()
);

create table if not exists az_push_tokens (
  token text primary key,
  user_id bigint not null references az_users(id) on delete cascade,
  created_at timestamptz default now()
);

create table if not exists az_packages (
  id bigserial primary key,
  owner_id bigint not null references az_users(id) on delete cascade,
  type text not null check (type in ('single','bundle','business')),
  title text not null,
  paid integer not null default 0,
  created_at timestamptz default now()
);
create index if not exists az_packages_owner on az_packages(owner_id);

create table if not exists az_events (
  id bigserial primary key,
  package_id bigint not null references az_packages(id) on delete cascade,
  slug text unique not null,
  kind text not null,
  audience text not null default 'all' check (audience in ('all','men','women')),
  lang text not null default 'ar' check (lang in ('ar','en','ku')),
  design text not null,
  header text,
  text_id text,
  custom_text text,
  fields text not null default '{}',
  photo_url text,
  music text,
  rsvp integer not null default 1,
  views integer not null default 0,
  created_at timestamptz default now()
);
create index if not exists az_events_package on az_events(package_id);

create table if not exists az_rsvps (
  id bigserial primary key,
  event_id bigint not null references az_events(id) on delete cascade,
  name text not null,
  phone text,
  attending integer not null default 1,
  count integer not null default 1,
  message text,
  device text,
  created_at timestamptz default now()
);
create index if not exists az_rsvps_event on az_rsvps(event_id);

create table if not exists az_payments (
  id bigserial primary key,
  package_id bigint not null references az_packages(id) on delete cascade,
  amount integer not null,
  method text not null,
  status text not null default 'pending' check (status in ('pending','success','failed')),
  external_id text,
  created_at timestamptz default now()
);

-- أمان: لا قراءة/كتابة مباشرة من مفاتيح anon — كل شي يمر عبر الخادم
alter table az_users enable row level security;
alter table az_push_tokens enable row level security;
alter table az_packages enable row level security;
alter table az_events enable row level security;
alter table az_rsvps enable row level security;
alter table az_payments enable row level security;

-- تخزين الصور والأصوات (عام للقراءة، والرفع فقط من الخادم بمفتاح service role)
insert into storage.buckets (id, name, public, file_size_limit)
values ('azima', 'azima', true, 8388608)
on conflict (id) do nothing;
