-- FOUNDER FOUNDATION (no powers yet). Run once in Supabase -> SQL Editor. Safe to run again.
-- Idea: who is the founder is decided ONLY by a row in `founders`, which only the project owner can add (here in the SQL Editor).
-- Nothing a user types, and nothing ORIS says, can create, change or read that table. Browsers cannot read it at all.
-- Later, Founder Mode (secret code + email code + passkey) will use is_founder() on the server for every privileged action.

create table if not exists public.founders (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  note     text check (note is null or length(note) <= 200)
);
alter table public.founders enable row level security;          -- no policy = nobody can read or write it from a browser
revoke all on public.founders from anon, authenticated;

-- Admin log: every privileged action will be written here by the server. It can only be added to, never edited or deleted.
create table if not exists public.audit_log (
  id     bigint generated always as identity primary key,
  at     timestamptz not null default now(),
  actor  uuid,
  action text    not null check (length(action) <= 80),
  ok     boolean not null,
  detail jsonb   not null default '{}'::jsonb check (length(detail::text) <= 4000)
);
alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;

create or replace function public.audit_block() returns trigger language plpgsql as $$
begin raise exception 'audit_log is append-only'; end $$;
drop trigger if exists audit_no_change   on public.audit_log;
drop trigger if exists audit_no_truncate on public.audit_log;
create trigger audit_no_change   before update or delete on public.audit_log for each row       execute function public.audit_block();
create trigger audit_no_truncate before truncate         on public.audit_log for each statement execute function public.audit_block();
-- (The database owner could still remove the triggers by hand. That is why Founder Mode will also keep an off-site copy.)

-- SERVER-ONLY helpers: callable only with the service_role key, which lives only in Cloudflare (never in the website).
create or replace function public.is_founder(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.founders where user_id = p_user);
$$;

create or replace function public.log_audit(p_actor uuid, p_action text, p_ok boolean, p_detail jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_log(actor, action, ok, detail) values (p_actor, left(p_action, 80), p_ok, coalesce(p_detail, '{}'::jsonb));
$$;

revoke all on function public.is_founder(uuid)                    from public, anon, authenticated;
revoke all on function public.log_audit(uuid, text, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.is_founder(uuid)                    to service_role;
grant execute on function public.log_audit(uuid, text, boolean, jsonb) to service_role;

-- HOW TO ADD YOURSELF (only when Founder Mode is built; do it here, by hand, never through the website):
--   insert into public.founders (user_id, note) select id, 'founder' from auth.users where email = 'THE-EMAIL-YOU-LOG-IN-WITH';
