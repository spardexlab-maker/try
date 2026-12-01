-- التسجيل بالإيميل + دالة az_sql حتى الخادم يشتغل على Supabase بالمفتاح السري فقط (بدون كلمة سر قاعدة البيانات)
alter table az_users alter column phone drop not null;
alter table az_users add column if not exists email text;
create unique index if not exists az_users_email on az_users(email);

-- ينفّذ استعلام الخادم ويرجّع الصفوف JSON.
-- محصور بـ service_role فقط: لا anon ولا authenticated يكدرون يستدعونه.
create or replace function public.az_sql(q text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r jsonb;
  n bigint;
begin
  if q ~* '^\s*(select|with)\s' then
    execute format('select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from (%s) t', q) into r;
  elsif q ~* '\sreturning\s' then
    execute format('with t as (%s) select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from t', q) into r;
  else
    execute q;
    get diagnostics n = row_count;
    r := jsonb_build_object('rowCount', n);
  end if;
  return r;
end;
$$;

revoke all on function public.az_sql(text) from public;
revoke all on function public.az_sql(text) from anon;
revoke all on function public.az_sql(text) from authenticated;
grant execute on function public.az_sql(text) to service_role;
