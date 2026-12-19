-- HUMAN X AI: chat history, daily message limit, image credits.
-- Run this ONCE in Supabase > SQL Editor > New query > paste > Run.
-- Safe to run again (uses IF NOT EXISTS / OR REPLACE).

create extension if not exists pgcrypto;

-- ---------- chat history (each user sees only their own rows) ----------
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
drop policy if exists "own messages" on public.messages;
create policy "own messages" on public.messages for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- daily message limit (counted by the server, not the browser) ----------
create table if not exists public.usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  chat_count int not null default 0,
  primary key (user_id, day)
);
alter table public.usage_daily enable row level security;   -- no policies: nobody can touch it directly

create or replace function public.use_chat_message(p_limit int default 40)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); d date := (now() at time zone 'Asia/Kolkata')::date; n int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  insert into usage_daily (user_id, day, chat_count) values (uid, d, 0) on conflict do nothing;
  update usage_daily set chat_count = chat_count + 1
    where user_id = uid and day = d and chat_count < p_limit returning chat_count into n;
  if n is null then
    select chat_count into n from usage_daily where user_id = uid and day = d;
    return jsonb_build_object('ok', false, 'reason', 'limit', 'used', n, 'limit', p_limit);
  end if;
  return jsonb_build_object('ok', true, 'used', n, 'limit', p_limit);
end $$;

-- ---------- credits: 20 for a new user, refreshed every 24 h, changed only by server functions ----------
create table if not exists public.credits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance int not null default 20 check (balance >= 0),
  refreshed_at timestamptz not null default now()
);
alter table public.credits enable row level security;
drop policy if exists "read own credits" on public.credits;
create policy "read own credits" on public.credits for select to authenticated using (user_id = auth.uid());
-- (no insert/update/delete policy: a user can never edit their own balance)

create or replace function public.get_credits()
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r credits;
begin
  if uid is null then return jsonb_build_object('ok', false); end if;
  insert into credits (user_id) values (uid) on conflict do nothing;
  select * into r from credits where user_id = uid for update;
  if now() - r.refreshed_at >= interval '24 hours' then
    update credits set balance = greatest(balance, 20), refreshed_at = now() where user_id = uid returning * into r;
  end if;
  return jsonb_build_object('ok', true, 'balance', r.balance, 'resets_at', r.refreshed_at + interval '24 hours');
end $$;

revoke all on function public.use_chat_message(int) from public, anon;
revoke all on function public.get_credits() from public, anon;
grant execute on function public.use_chat_message(int) to authenticated;
grant execute on function public.get_credits() to authenticated;
