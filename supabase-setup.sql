-- Run this entire script in Supabase Dashboard -> SQL Editor -> New query.
create extension if not exists pgcrypto;

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null check (char_length(sender_name) between 1 and 70),
  message text not null check (char_length(message) between 1 and 1000),
  sender_token text not null,
  reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.wishes enable row level security;

-- Visitors may submit a wish, but cannot read the full wishes table.
drop policy if exists "Anyone can send a wish" on public.wishes;
create policy "Anyone can send a wish" on public.wishes
  for insert to anon, authenticated
  with check (
    char_length(sender_name) between 1 and 70 and
    char_length(message) between 1 and 1000 and
    char_length(sender_token) >= 20
  );

-- Authenticated users are treated as the private family admin.
-- Keep public sign-ups disabled and create only your father's admin account.
drop policy if exists "Admin can read wishes" on public.wishes;
create policy "Admin can read wishes" on public.wishes
  for select to authenticated using (true);

drop policy if exists "Admin can reply to wishes" on public.wishes;
create policy "Admin can reply to wishes" on public.wishes
  for update to authenticated using (true) with check (true);

-- Visitors can retrieve only the wishes linked to the private token stored in their browser.
create or replace function public.get_my_wishes(p_sender_token text)
returns table(id uuid, sender_name text, message text, reply text, replied_at timestamptz, created_at timestamptz)
language sql
security definer
set search_path = public
as $$
  select w.id, w.sender_name, w.message, w.reply, w.replied_at, w.created_at
  from public.wishes w
  where w.sender_token = p_sender_token
  order by w.created_at desc;
$$;
revoke all on function public.get_my_wishes(text) from public;
grant execute on function public.get_my_wishes(text) to anon, authenticated;

grant insert on public.wishes to anon, authenticated;
grant select, update on public.wishes to authenticated;
