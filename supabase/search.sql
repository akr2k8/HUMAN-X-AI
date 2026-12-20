-- HUMAN X AI: web-search limits. Run ONCE in Supabase > SQL Editor (safe to run again).
-- Free search plan = 1,000 searches a month, so: a few per person per day AND a hard monthly cap for everybody.
create table if not exists public.search_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.search_usage enable row level security;   -- no policy = nobody can read or write it directly
revoke all on table public.search_usage from anon, authenticated;

create or replace function public.use_search(p_user_limit int default 3, p_month_cap int default 900)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone 'Asia/Kolkata')::date;
  ulim int := greatest(1, least(coalesce(p_user_limit, 3), 50));      -- a caller cannot pick a silly limit
  mcap int := greatest(1, least(coalesce(p_month_cap, 900), 1000000));
  month_total int;
  n int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  select coalesce(sum(s.n), 0) into month_total from public.search_usage s where s.day >= date_trunc('month', d)::date;
  if month_total >= mcap then return jsonb_build_object('ok', false, 'reason', 'month_cap'); end if;
  insert into public.search_usage (user_id, day, n) values (uid, d, 0) on conflict do nothing;
  update public.search_usage set n = search_usage.n + 1
    where user_id = uid and day = d and search_usage.n < ulim returning search_usage.n into n;
  if n is null then return jsonb_build_object('ok', false, 'reason', 'user_limit', 'limit', ulim); end if;
  return jsonb_build_object('ok', true, 'used', n, 'limit', ulim);
end $$;

revoke all on function public.use_search(int, int) from public, anon, authenticated;
grant execute on function public.use_search(int, int) to authenticated;
