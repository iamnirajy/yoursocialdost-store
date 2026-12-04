-- Your Social Dost: owner admin panel (/admin) + email alerts
-- Run once in Supabase → SQL Editor. Safe to run again.

-- 1) Who is the owner
create or replace function public.is_admin() returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'yoursocialdost@gmail.com'
$$;

-- 2) Every "Order on WhatsApp" click, from guests and logged-in customers
create table if not exists public.enquiries (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid default auth.uid() references auth.users on delete set null,
  name text check (char_length(name) <= 80),
  phone text check (char_length(phone) <= 20),
  email text check (char_length(email) <= 120),
  business text check (char_length(business) <= 500),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 30),
  total integer check (total between 0 and 100000000),
  currency text default 'INR' check (char_length(currency) <= 5),
  channel text check (char_length(channel) <= 20),
  page text check (char_length(page) <= 80),
  status text not null default 'new' check (status in ('new','contacted','won','lost')),
  admin_note text check (char_length(admin_note) <= 1000)
);
alter table public.enquiries enable row level security;
drop policy if exists "Anyone can send an enquiry" on public.enquiries;
create policy "Anyone can send an enquiry" on public.enquiries for insert to anon, authenticated
  with check ((user_id is null or user_id = auth.uid()) and status = 'new' and admin_note is null);
drop policy if exists "Owner reads enquiries" on public.enquiries;
create policy "Owner reads enquiries" on public.enquiries for select to authenticated using (public.is_admin());
drop policy if exists "Owner updates enquiries" on public.enquiries;
create policy "Owner updates enquiries" on public.enquiries for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant insert on public.enquiries to anon, authenticated;
grant select, update on public.enquiries to authenticated;

-- 3) Owner can see and update everything else the panel shows
drop policy if exists "Owner reads all orders" on public.orders;
create policy "Owner reads all orders" on public.orders for select to authenticated using (public.is_admin());
drop policy if exists "Owner updates orders" on public.orders;
create policy "Owner updates orders" on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant update (status) on public.orders to authenticated;

drop policy if exists "Owner reads all profiles" on public.profiles;
create policy "Owner reads all profiles" on public.profiles for select to authenticated using (public.is_admin());

drop policy if exists "Owner reads bot keywords" on public.dm_keywords;
create policy "Owner reads bot keywords" on public.dm_keywords for select to authenticated using (public.is_admin());
drop policy if exists "Owner switches bot keywords" on public.dm_keywords;
create policy "Owner switches bot keywords" on public.dm_keywords for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.dm_keywords to authenticated;
grant update (active) on public.dm_keywords to authenticated;

drop policy if exists "Owner reads bot events" on public.dm_events;
create policy "Owner reads bot events" on public.dm_events for select to authenticated using (public.is_admin());
grant select on public.dm_events to authenticated;

-- Customers with their login email (emails live in auth.users, so this runs as the owner only)
create or replace function public.admin_customers()
returns table (id uuid, email text, name text, phone text, business text, joined timestamptz, last_seen timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
    select u.id, u.email::text, p.name, p.phone, p.business, u.created_at, u.last_sign_in_at
    from auth.users u left join public.profiles p on p.id = u.id
    order by u.created_at desc;
end $$;
revoke all on function public.admin_customers() from public, anon;
grant execute on function public.admin_customers() to authenticated;

-- 4) Email alerts: new bookings and enquiries are posted to a Google Apps Script that emails you
create extension if not exists pg_net;
create table if not exists public.alert_settings (key text primary key, value text);
alter table public.alert_settings enable row level security;          -- no policies: only the database itself reads it
insert into public.alert_settings (key, value)
  values ('alert_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
  on conflict (key) do nothing;

create or replace function public.notify_owner() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_url text; v_secret text;
begin
  select value into v_url from public.alert_settings where key = 'email_webhook';
  select value into v_secret from public.alert_settings where key = 'alert_secret';
  if v_url is not null then
    perform net.http_post(
      url := v_url,
      body := jsonb_build_object('table', TG_TABLE_NAME, 'secret', v_secret, 'record', to_jsonb(new)),
      headers := '{"Content-Type": "application/json"}'::jsonb,
      timeout_milliseconds := 8000);
  end if;
  return new;
exception when others then
  return new;   -- an email problem must never block a booking
end $$;

drop trigger if exists email_new_booking on public.bookings;
create trigger email_new_booking after insert on public.bookings for each row execute function public.notify_owner();
drop trigger if exists email_new_enquiry on public.enquiries;
create trigger email_new_enquiry after insert on public.enquiries for each row execute function public.notify_owner();
