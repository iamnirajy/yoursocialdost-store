-- Your Social Dost: customer accounts + orders
-- Run once in Supabase → SQL Editor → New query → Run.

-- Customer details (one row per logged-in customer)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  phone text,
  business text,
  updated_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "Customers manage their own profile"
  on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

-- Orders sent from the website while logged in
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  items jsonb not null,
  total integer,
  currency text default 'INR',
  note text,
  status text not null default 'Sent on WhatsApp',
  created_at timestamptz default now()
);
alter table public.orders enable row level security;
create policy "Customers read their own orders"
  on public.orders for select using (auth.uid() = user_id);
create policy "Customers create their own orders"
  on public.orders for insert with check (auth.uid() = user_id);
-- Let logged-in customers reach these tables through the website (RLS above still limits them to their own rows)
grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.orders to authenticated;

-- No update/delete policy: only you (from the Supabase dashboard) can change an order's status.
-- Suggested statuses: Sent on WhatsApp → In progress → Delivered
