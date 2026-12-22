-- HUMAN X AI: abuse limits for stored data. Run ONCE in Supabase > SQL Editor (safe to run again).
-- Why: the website talks to the database directly for chat history. Without caps, someone could call that
-- API in a loop and fill the free database. The daily chat limit does not cover that, so we cap rows per user.
create or replace function public.cap_user_rows() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare n int; cap int;
begin
  if tg_table_name = 'conversations' then
    cap := 300; select count(*) into n from public.conversations where user_id = new.user_id;
  else
    cap := 5000; select count(*) into n from public.messages where user_id = new.user_id;
  end if;
  if n >= cap then raise exception 'limit_reached' using errcode = 'P0001'; end if;
  return new;
end $$;
revoke all on function public.cap_user_rows() from public, anon, authenticated;

drop trigger if exists cap_conversations on public.conversations;
create trigger cap_conversations before insert on public.conversations for each row execute function public.cap_user_rows();
drop trigger if exists cap_messages on public.messages;
create trigger cap_messages before insert on public.messages for each row execute function public.cap_user_rows();
