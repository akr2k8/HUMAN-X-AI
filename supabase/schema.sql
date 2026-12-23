-- =====================================================================
-- HUMAN X AI database. Run ONCE in Supabase > SQL Editor > New query > paste > Run.
-- Safe to run again.
--
-- CREDIT POLICY (official):
--   * every registered user gets exactly 20 image credits, ONCE in their lifetime
--   * NO 24-hour refresh, NO daily top-up
--   * one image = 4 credits
--   * a user can never change their own balance; only server-side functions can
--     grant or spend credits, and those can be called ONLY with the server's
--     service_role key (kept secret in Cloudflare, never in the website)
-- The daily CHAT limit (40 messages/day) is separate and has nothing to do with credits.
-- =====================================================================


-- Start clean on the private objects so re-running always ends in the right state.
-- (If an older version of this file was run before, this removes its 24-hour refresh logic.)
drop function if exists public.get_credits();
alter table if exists public.credits drop column if exists refreshed_at;

-- ---------------------------------------------------------------------
-- 1. CHAT HISTORY: each user can see and change only their own rows
-- ---------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) <= 20000),
  meta jsonb,
  created_at timestamptz not null default now()
);
create index if not exists conversations_user_idx on public.conversations (user_id, updated_at desc);
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists "own conversations" on public.conversations;
create policy "own conversations" on public.conversations for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- a message must belong to the user AND sit inside the user's own conversation
drop policy if exists "own messages" on public.messages;
create policy "own messages" on public.messages for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid())
  );

-- ---------------------------------------------------------------------
-- 2. DAILY CHAT LIMIT (counted in the database, not in the browser)
-- ---------------------------------------------------------------------
create table if not exists public.usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  chat_count int not null default 0,
  primary key (user_id, day)
);
alter table public.usage_daily enable row level security;      -- no policy = nobody can read or write it directly

create or replace function public.use_chat_message(p_limit int default 40)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone 'Asia/Kolkata')::date;
  lim int := greatest(1, least(coalesce(p_limit, 40), 1000));   -- a caller cannot pick a silly limit
  n int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  insert into public.usage_daily (user_id, day, chat_count) values (uid, d, 0) on conflict do nothing;
  update public.usage_daily set chat_count = chat_count + 1
    where user_id = uid and day = d and chat_count < lim returning chat_count into n;
  if n is null then
    select chat_count into n from public.usage_daily where user_id = uid and day = d;
    return jsonb_build_object('ok', false, 'reason', 'limit', 'used', n, 'limit', lim);
  end if;
  return jsonb_build_object('ok', true, 'used', n, 'limit', lim);
end $$;

-- ---------------------------------------------------------------------
-- 3. IMAGE CREDITS: 20 once per lifetime, no refresh
-- ---------------------------------------------------------------------
create table if not exists public.credits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance int not null check (balance >= 0),
  created_at timestamptz not null default now()
);
-- every change is written down here (grants and spends), so credits can always be audited
create table if not exists public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta int not null,
  reason text not null,         -- 'signup_grant', 'image', 'refund', 'premium' ...
  ref text,                     -- e.g. an image request id
  balance_after int not null,
  created_at timestamptz not null default now()
);
create index if not exists credit_ledger_user_idx on public.credit_ledger (user_id, created_at desc);
-- the one-time signup gift can happen only once per user, even if two requests race
create unique index if not exists credit_ledger_one_signup_grant on public.credit_ledger (user_id) where reason = 'signup_grant';

alter table public.credits enable row level security;
alter table public.credit_ledger enable row level security;
drop policy if exists "read own credits" on public.credits;
create policy "read own credits" on public.credits for select to authenticated using (user_id = auth.uid());
drop policy if exists "read own ledger" on public.credit_ledger;
create policy "read own ledger" on public.credit_ledger for select to authenticated using (user_id = auth.uid());
-- (no insert / update / delete policy exists, so a user can never edit credits)

-- INTERNAL helper: creates the one-time 20-credit gift if this user never had it. Nobody can call it directly.
create or replace function public.ensure_credits(p_user uuid)
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare b int;
begin
  if not exists (select 1 from public.credit_ledger where user_id = p_user and reason = 'signup_grant') then
    insert into public.credits (user_id, balance) values (p_user, 20) on conflict (user_id) do nothing;
    if found then
      insert into public.credit_ledger (user_id, delta, reason, balance_after) values (p_user, 20, 'signup_grant', 20)
        on conflict do nothing;
    end if;
  end if;
  select balance into b from public.credits where user_id = p_user;
  return coalesce(b, 0);
end $$;

-- The ONE-TIME gift. Creates the user's row with 20 credits if (and only if) they never had one.
-- Called with the user's own login by the chat page to READ the balance. It can never add credits
-- to a user who already has a row, so calling it again and again changes nothing.
create or replace function public.get_credits()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'balance', public.ensure_credits(uid), 'per_image', 4, 'free_grant', 20);
end $$;

-- SERVER-ONLY: take credits (for an image). Atomic: it cannot go below zero, and cannot be double-spent.
create or replace function public.spend_credits(p_user uuid, p_amount int, p_ref text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare b int;
begin
  if p_amount is null or p_amount <= 0 then return jsonb_build_object('ok', false, 'reason', 'bad_amount'); end if;
  perform public.ensure_credits(p_user);
  update public.credits set balance = balance - p_amount where user_id = p_user and balance >= p_amount returning balance into b;
  if b is null then
    return jsonb_build_object('ok', false, 'reason', 'not_enough', 'balance', coalesce((select balance from public.credits where user_id = p_user), 0));
  end if;
  insert into public.credit_ledger (user_id, delta, reason, ref, balance_after) values (p_user, -p_amount, 'image', p_ref, b);
  return jsonb_build_object('ok', true, 'balance', b);
end $$;

-- SERVER-ONLY: give credits back (only when an image FAILED after it was charged) or grant later (premium).
create or replace function public.grant_credits(p_user uuid, p_amount int, p_reason text, p_ref text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare b int;
begin
  if p_amount is null or p_amount <= 0 or p_reason is null or p_reason = 'signup_grant' then
    return jsonb_build_object('ok', false, 'reason', 'bad_request');
  end if;
  update public.credits set balance = balance + p_amount where user_id = p_user returning balance into b;
  if b is null then return jsonb_build_object('ok', false, 'reason', 'no_account'); end if;
  insert into public.credit_ledger (user_id, delta, reason, ref, balance_after) values (p_user, p_amount, p_reason, p_ref, b);
  return jsonb_build_object('ok', true, 'balance', b);
end $$;

-- ---------------------------------------------------------------------
-- 3b. PICTURE TRIES PER DAY (protects the free AI allowance; separate from credits)
-- ---------------------------------------------------------------------
create table if not exists public.image_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.image_usage enable row level security;   -- no policy = users can never read or change it
revoke all on table public.image_usage from anon, authenticated;

-- SERVER-ONLY. The day is in UTC because Cloudflare's free AI allowance resets at 00:00 UTC.
create or replace function public.use_image_try(p_user uuid, p_user_limit int default 10, p_site_cap int default 60)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  d date := (now() at time zone 'utc')::date;
  total int;
  mine int;
begin
  perform pg_advisory_xact_lock(hashtext('oris_image_day'));   -- two requests cannot both take the last place
  select coalesce(sum(i.n), 0) into total from public.image_usage i where i.day = d;
  if total >= p_site_cap then return jsonb_build_object('ok', false, 'reason', 'site_limit'); end if;
  insert into public.image_usage (user_id, day, n) values (p_user, d, 0) on conflict do nothing;
  update public.image_usage set n = image_usage.n + 1
    where user_id = p_user and day = d and image_usage.n < p_user_limit returning image_usage.n into mine;
  if mine is null then return jsonb_build_object('ok', false, 'reason', 'user_limit'); end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.use_image_try(uuid, int, int) from public, anon, authenticated;
grant execute on function public.use_image_try(uuid, int, int) to service_role;

-- ---------------------------------------------------------------------
-- 4. PERMISSIONS (belt and braces on top of RLS)
-- ---------------------------------------------------------------------
-- nobody who is not signed in can touch anything
revoke all on public.conversations, public.messages, public.usage_daily, public.credits, public.credit_ledger from anon;
-- signed-in users: chat history yes; credits and ledger READ ONLY; usage not at all
revoke all on public.usage_daily, public.credits, public.credit_ledger from authenticated;
grant select, insert, update, delete on public.conversations, public.messages to authenticated;
grant select on public.credits, public.credit_ledger to authenticated;
grant usage, select on all sequences in schema public to service_role;
grant select, insert, update, delete on public.credits, public.credit_ledger, public.usage_daily to service_role;

-- functions: nobody by default
revoke all on function public.use_chat_message(int) from public, anon, authenticated;
revoke all on function public.get_credits() from public, anon, authenticated;
revoke all on function public.ensure_credits(uuid) from public, anon, authenticated;
revoke all on function public.spend_credits(uuid, int, text) from public, anon, authenticated;
revoke all on function public.grant_credits(uuid, int, text, text) from public, anon, authenticated;
-- signed-in users may call exactly these two (they only ever act on the caller's own account)
grant execute on function public.use_chat_message(int) to authenticated;
grant execute on function public.get_credits() to authenticated;
-- ONLY the server (service_role key) may spend or grant credits
grant execute on function public.spend_credits(uuid, int, text) to service_role;
grant execute on function public.grant_credits(uuid, int, text, text) to service_role;

-- ---------------------------------------------------------------------
-- 5. Existing users: give the one-time 20 to people who registered before this file was run
-- ---------------------------------------------------------------------
insert into public.credits (user_id, balance)
  select id, 20 from auth.users on conflict (user_id) do nothing;
insert into public.credit_ledger (user_id, delta, reason, balance_after)
  select c.user_id, 20, 'signup_grant', c.balance from public.credits c
  where not exists (select 1 from public.credit_ledger l where l.user_id = c.user_id and l.reason = 'signup_grant')
  on conflict do nothing;
