-- Your Social Dost: free 15-min growth call bookings (GROW keyword → /book)
-- Run once in Supabase → SQL Editor → New query → Run. Safe to run again.
-- Hours: every day 9:00 AM to 12:00 midnight IST, 15-minute slots (last slot 11:45 PM).

create table if not exists public.bookings (
  id          bigint generated always as identity primary key,
  slot_start  timestamptz not null,
  name        text not null check (char_length(name) between 2 and 80),
  whatsapp    text not null check (whatsapp ~ '^[0-9]{10,15}$'),
  business    text check (char_length(business) <= 120),
  note        text check (char_length(note) <= 500),
  source      text check (char_length(source) <= 40),
  status      text not null default 'booked' check (status in ('booked','done','no-show','cancelled')),
  created_at  timestamptz not null default now()
);

-- One live booking per slot (a cancelled slot can be booked again)
create unique index if not exists bookings_one_per_slot on public.bookings (slot_start) where status <> 'cancelled';
create index if not exists bookings_by_time on public.bookings (slot_start);

alter table public.bookings enable row level security;

-- Visitors never read or write the table directly. Only you (signed in on the site as yoursocialdost@gmail.com) can see and update bookings.
drop policy if exists "Owner reads bookings" on public.bookings;
create policy "Owner reads bookings" on public.bookings for select
  using ((auth.jwt() ->> 'email') = 'yoursocialdost@gmail.com');
drop policy if exists "Owner updates bookings" on public.bookings;
create policy "Owner updates bookings" on public.bookings for update
  using ((auth.jwt() ->> 'email') = 'yoursocialdost@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'yoursocialdost@gmail.com');
grant select, update on public.bookings to authenticated;

-- Which slots are taken (times only, no names or numbers), for the booking page
create or replace function public.booked_slots(p_from timestamptz, p_to timestamptz)
returns setof timestamptz
language sql stable security definer set search_path = public as $$
  select slot_start from public.bookings
  where status <> 'cancelled' and slot_start >= p_from and slot_start < p_to
    and p_to - p_from <= interval '31 days';
$$;
revoke all on function public.booked_slots(timestamptz, timestamptz) from public;
grant execute on function public.booked_slots(timestamptz, timestamptz) to anon, authenticated;

-- Book a slot: checks the hours, the 15-minute grid and the number, and refuses a taken slot
create or replace function public.book_slot(p_slot timestamptz, p_name text, p_whatsapp text,
  p_business text default null, p_note text default null, p_source text default null)
returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  v_local timestamp := p_slot at time zone 'Asia/Kolkata';
  v_num   text := regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g');
  v_id    bigint;
begin
  if length(v_num) = 10 then v_num := '91' || v_num; end if;              -- Indian number without country code
  if length(v_num) = 12 and left(v_num, 2) = '91' and substr(v_num, 3, 1) not in ('6','7','8','9') then
    return json_build_object('ok', false, 'error', 'number');
  end if;
  if length(v_num) not between 11 and 15 then return json_build_object('ok', false, 'error', 'number'); end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then return json_build_object('ok', false, 'error', 'name'); end if;
  if extract(minute from v_local)::int % 15 <> 0 or extract(second from v_local) <> 0
     or extract(hour from v_local)::int < 9 then                             -- 9:00 AM … 11:45 PM
    return json_build_object('ok', false, 'error', 'slot');
  end if;
  if p_slot < now() + interval '30 minutes' or p_slot > now() + interval '15 days' then
    return json_build_object('ok', false, 'error', 'slot');
  end if;
  if (select count(*) from public.bookings
      where whatsapp = v_num and status = 'booked' and slot_start > now()) >= 2 then
    return json_build_object('ok', false, 'error', 'limit');                -- max 2 upcoming calls per number
  end if;
  insert into public.bookings (slot_start, name, whatsapp, business, note, source)
  values (p_slot, btrim(p_name), v_num, nullif(btrim(coalesce(p_business,'')), ''),
          nullif(btrim(coalesce(p_note,'')), ''), left(coalesce(p_source, 'site'), 40))
  returning id into v_id;
  return json_build_object('ok', true, 'id', v_id, 'whatsapp', v_num);
exception when unique_violation then
  return json_build_object('ok', false, 'error', 'taken');
end;
$$;
revoke all on function public.book_slot(timestamptz, text, text, text, text, text) from public;
grant execute on function public.book_slot(timestamptz, text, text, text, text, text) to anon, authenticated;

-- Handy view for you in the SQL editor:  select * from upcoming_calls;
create or replace view public.upcoming_calls with (security_invoker = true) as
  select id, to_char(slot_start at time zone 'Asia/Kolkata', 'Dy DD Mon, HH12:MI AM') as call_time_ist,
         name, '+' || whatsapp as whatsapp, business, note, source, status
  from public.bookings where slot_start > now() - interval '1 hour' and status = 'booked'
  order by slot_start;

-- GROW keyword for the Instagram DM bot (comment or DM "GROW" → booking link)
insert into public.dm_keywords (keyword, active, require_follow, button_text, comment_replies, dm_intro, deliver_text, link)
select 'GROW', true, false, 'Book my free call', comment_replies,
  'Hey! 👋 Main Bolu, Your Social Dost se. Niraj ke saath FREE 15-min growth call book karo — apna din aur time khud choose karo. Neeche tap karo 👇',
  'Ye raha booking link 📅 Apna slot choose karo, Niraj tumhe usi time WhatsApp call karega. Roz 9 AM se raat 12 tak slots khule hain 🚀',
  'https://yoursocialdost.vercel.app/book?src=ig_grow'
from public.dm_keywords where keyword = 'SPY'
  and not exists (select 1 from public.dm_keywords where keyword = 'GROW');
