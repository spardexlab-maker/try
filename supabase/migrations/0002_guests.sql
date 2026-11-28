-- قائمة المدعوين: رابط شخصي لكل ضيف + تتبّع الفتح والرد
create table if not exists az_guests (
  id bigserial primary key,
  event_id bigint not null references az_events(id) on delete cascade,
  name text not null,
  phone text,
  token text unique not null,
  seats integer not null default 1,
  opened_at timestamptz,
  rsvp_id bigint references az_rsvps(id) on delete set null,
  created_at timestamptz default now()
);
create index if not exists az_guests_event on az_guests(event_id);
alter table az_guests enable row level security;
