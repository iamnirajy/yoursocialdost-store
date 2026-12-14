-- Online payments (Cashfree) for the Your Social Dost store and TickDost pay links.
-- Applied to the live project on 15 Dec 2026. Safe to read; re-running needs care (policies exist).
--
-- Only the payment edge function (supabase/functions/pay, service role) writes payments.
-- The owner reads everything (is_admin), customers read their own.

-- Business details printed on receipts. One row.
create table if not exists public.biz_settings (
  id int primary key default 1 check (id = 1),
  legal_name text not null default 'Your Social Dost',
  address text default 'Nalasopara East, Palghar, Maharashtra 401209',
  state text default 'Maharashtra',
  gstin text,
  email text default 'yoursocialdost@gmail.com',
  phone text default '+91 97672 42478',
  updated_at timestamptz default now()
);
insert into public.biz_settings (id) values (1) on conflict do nothing;
alter table public.biz_settings enable row level security;
create policy "Owner manages business settings" on public.biz_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- Private payment links the owner sends (TickDost plans, custom quotes).
create table if not exists public.pay_links (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 2 and 120),
  amount integer not null check (amount between 1 and 500000),
  email text not null check (email ~ '^\S+@\S+\.\S+$'),
  name text,
  phone text,
  td_months integer check (td_months is null or td_months between 1 and 36),
  note text,
  status text not null default 'open' check (status in ('open','paid','cancelled')),
  paid_order_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.pay_links enable row level security;
create policy "Owner manages pay links" on public.pay_links
  for all using (public.is_admin()) with check (public.is_admin());

create sequence if not exists public.receipt_seq;

-- One row per checkout attempt; becomes 'paid' only after Cashfree confirms it.
create table if not exists public.pay_orders (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{3,45}$'),
  kind text not null check (kind in ('store','link')),
  user_id uuid references auth.users(id) on delete set null,
  link_id uuid references public.pay_links(id) on delete set null,
  name text,
  email text,
  phone text,
  items jsonb not null default '[]'::jsonb,
  amount integer not null check (amount >= 1),
  currency text not null default 'INR',
  note text,
  status text not null default 'created' check (status in ('created','paid','failed','expired')),
  cf_order_id text,
  cf_payment_id text,
  method text,
  receipt_no text unique,
  store_order_id bigint,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists pay_orders_created_idx on public.pay_orders (created_at desc);
create index if not exists pay_orders_user_idx on public.pay_orders (user_id);
alter table public.pay_orders enable row level security;
create policy "Owner reads payments" on public.pay_orders for select using (public.is_admin());
create policy "Customers read their own payments" on public.pay_orders for select using (user_id = auth.uid());

-- Store orders can now come from a paid checkout, including guests without an account.
alter table public.orders alter column user_id drop not null;
alter table public.orders add column if not exists pay_order_id text;
drop policy if exists "Customers create their own orders" on public.orders;
create policy "Customers create their own orders" on public.orders
  for insert with check (auth.uid() = user_id and status = 'Sent on WhatsApp' and pay_order_id is null);

-- Called by the payment function after Cashfree confirms the money. Safe to call twice.
create or replace function public.pay_mark_paid(p_id text, p_cf_payment_id text, p_method text, p_amount numeric)
returns jsonb
language plpgsql security definer
set search_path = public, auth
as $$
declare
  o public.pay_orders;
  l public.pay_links;
  v_uid uuid;
  v_order bigint;
  v_now timestamp := now() at time zone 'Asia/Kolkata';
  v_fy text;
  v_no text;
begin
  select * into o from public.pay_orders where id = p_id for update;
  if not found then raise exception 'unknown order %', p_id; end if;
  if o.status = 'paid' then
    return jsonb_build_object('ok', true, 'already', true, 'receipt', o.receipt_no);
  end if;
  if p_amount is null or round(p_amount) <> o.amount then
    raise exception 'amount mismatch for %', p_id;
  end if;

  -- Indian financial year, April to March: YSD/2026-27/0001
  v_fy := case when extract(month from v_now) >= 4
              then to_char(v_now, 'YYYY') || '-' || to_char(v_now + interval '1 year', 'YY')
              else to_char(v_now - interval '1 year', 'YYYY') || '-' || to_char(v_now, 'YY') end;
  v_no := 'YSD/' || v_fy || '/' || lpad(nextval('public.receipt_seq')::text, 4, '0');
  v_uid := coalesce(o.user_id, (select u.id from auth.users u where lower(u.email) = lower(o.email) limit 1));

  if o.kind = 'store' then
    insert into public.orders (user_id, items, total, currency, note, status, pay_order_id)
    values (v_uid, o.items, o.amount, 'INR', o.note, 'Paid', o.id)
    returning id into v_order;
  else
    select * into l from public.pay_links where id = o.link_id for update;
    update public.pay_links set status = 'paid', paid_order_id = o.id, paid_at = now() where id = o.link_id;
    if l.td_months is not null then
      insert into public.td_access as a (email, plan, active_until, note, updated_at)
      values (lower(l.email),
              l.td_months || case when l.td_months = 1 then ' month' else ' months' end,
              now() + make_interval(months => l.td_months),
              'Paid online ' || o.id, now())
      on conflict (email) do update
        set active_until = case when a.active_until is null then null
                                else greatest(a.active_until, now()) + make_interval(months => l.td_months) end,
            plan = excluded.plan, note = excluded.note, updated_at = now();
    end if;
  end if;

  update public.pay_orders
     set status = 'paid', paid_at = now(), cf_payment_id = p_cf_payment_id, method = p_method,
         receipt_no = v_no, store_order_id = v_order, user_id = coalesce(user_id, v_uid)
   where id = p_id;
  return jsonb_build_object('ok', true, 'receipt', v_no);
end $$;
revoke all on function public.pay_mark_paid(text, text, text, numeric) from public, anon, authenticated;
grant execute on function public.pay_mark_paid(text, text, text, numeric) to service_role;

-- What the pay page may show to whoever holds the (unguessable) link.
create or replace function public.pay_link_public(p_id uuid)
returns table (title text, amount integer, name text, email_hint text, phone text, status text, td_months integer)
language sql stable security definer
set search_path = public
as $$
  select l.title, l.amount, l.name,
         regexp_replace(l.email, '^(.)[^@]*(@.*)$', '\1•••\2'),
         l.phone, l.status, l.td_months
  from public.pay_links l where l.id = p_id;
$$;
grant execute on function public.pay_link_public(uuid) to anon, authenticated;

-- A paid receipt, for whoever holds the (unguessable) order id.
create or replace function public.receipt_get(p_id text)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
           'order', to_jsonb(o) - 'user_id' - 'cf_order_id' - 'link_id' - 'store_order_id',
           'biz', to_jsonb(b) - 'id' - 'updated_at')
  from public.pay_orders o cross join public.biz_settings b
  where o.id = p_id and o.status = 'paid';
$$;
grant execute on function public.receipt_get(text) to anon, authenticated;

-- Owner: every TickDost customer with plan, workspace, number and 30-day usage.
create or replace function public.admin_td_customers()
returns table (
  email text, plan text, active_until timestamptz, access_note text, has_access boolean,
  user_id uuid, signed_up timestamptz, last_sign_in timestamptz,
  workspace_id uuid, workspace_name text, members integer,
  wa_number text, wa_status text, wa_quality text,
  msgs_out_30d integer, msgs_in_30d integer, campaigns_30d integer, est_cost_30d numeric, last_activity timestamptz)
language plpgsql stable security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
  with people as (
    select lower(a.email) as em from public.td_access a
    union
    select lower(u.email) from public.td_members m join auth.users u on u.id = m.user_id where m.role = 'owner'
  ),
  ws as (
    select m.workspace_id, lower(u.email) as em, w.name
    from public.td_members m
    join auth.users u on u.id = m.user_id
    join public.td_workspaces w on w.id = m.workspace_id
    where m.role = 'owner'
  ),
  msg as (
    -- Same rate card as TickDost (src/lib/pricing.ts), rupees before GST.
    select t.workspace_id,
           count(*) filter (where t.direction = 'out')::int as o,
           count(*) filter (where t.direction = 'in')::int as i,
           sum(case when t.direction = 'out' and t.pricing_category is not null and t.status in ('delivered','read')
                    then case upper(t.pricing_category) when 'MARKETING' then 0.8631 else 0.115 end
                    else 0 end) as cost
    from public.td_messages t
    where t.created_at > now() - interval '30 days'
    group by t.workspace_id
  ),
  last_msg as (select t.workspace_id, max(t.created_at) as last_at from public.td_messages t group by t.workspace_id),
  camp as (select c.workspace_id, count(*)::int as n from public.td_campaigns c
           where c.created_at > now() - interval '30 days' group by c.workspace_id),
  mem as (select m.workspace_id, count(*)::int as n from public.td_members m group by m.workspace_id),
  nums as (select n.workspace_id,
                  string_agg(coalesce(n.display_phone_number, n.phone_number_id), ', ') as num,
                  string_agg(coalesce(n.status, ''), ', ') as st,
                  string_agg(coalesce(n.quality_rating, ''), ', ') as q
           from public.td_wa_numbers n group by n.workspace_id)
  select p.em, a.plan, a.active_until, a.note,
         (a.email is not null and (a.active_until is null or a.active_until > now())),
         u.id, u.created_at, u.last_sign_in_at,
         ws.workspace_id, ws.name, coalesce(mem.n, 0),
         nums.num, nums.st, nums.q,
         coalesce(msg.o, 0), coalesce(msg.i, 0), coalesce(camp.n, 0),
         round(coalesce(msg.cost, 0), 2), last_msg.last_at
  from people p
  left join public.td_access a on lower(a.email) = p.em
  left join auth.users u on lower(u.email) = p.em
  left join ws on ws.em = p.em
  left join msg on msg.workspace_id = ws.workspace_id
  left join last_msg on last_msg.workspace_id = ws.workspace_id
  left join camp on camp.workspace_id = ws.workspace_id
  left join mem on mem.workspace_id = ws.workspace_id
  left join nums on nums.workspace_id = ws.workspace_id
  order by coalesce(last_msg.last_at, a.updated_at, u.created_at) desc nulls last;
end $$;
revoke all on function public.admin_td_customers() from public, anon;
grant execute on function public.admin_td_customers() to authenticated;

-- Owner: give or extend TickDost by email. 0 months = no end date. Works before they sign up.
create or replace function public.admin_td_grant(p_email text, p_months integer, p_note text default null)
returns void
language plpgsql security definer
set search_path = public
as $$
declare v_email text := lower(trim(p_email));
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if v_email !~ '^\S+@\S+\.\S+$' then raise exception 'Enter a valid email'; end if;
  if p_months is null or p_months < 0 or p_months > 36 then raise exception 'Months must be 0 to 36'; end if;
  insert into public.td_access as a (email, plan, active_until, note, updated_at)
  values (v_email,
          case when p_months = 0 then 'No end date'
               else p_months || case when p_months = 1 then ' month' else ' months' end end,
          case when p_months = 0 then null else now() + make_interval(months => p_months) end,
          coalesce(nullif(trim(p_note), ''), 'Given by owner'), now())
  on conflict (email) do update
    set active_until = case when p_months = 0 then null
                            else greatest(coalesce(a.active_until, now()), now()) + make_interval(months => p_months) end,
        plan = excluded.plan, note = excluded.note, updated_at = now();
end $$;
revoke all on function public.admin_td_grant(text, integer, text) from public, anon;
grant execute on function public.admin_td_grant(text, integer, text) to authenticated;

-- Owner: stop TickDost now (keeps the row as history; giving months again restarts it).
create or replace function public.admin_td_stop(p_email text)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.td_access
     set active_until = now(), note = 'Stopped by owner', updated_at = now()
   where email = lower(trim(p_email));
end $$;
revoke all on function public.admin_td_stop(text) from public, anon;
grant execute on function public.admin_td_stop(text) to authenticated;

-- Email the owner when a payment lands (same Apps Script alert hook as bookings and enquiries).
drop trigger if exists email_payment_received on public.pay_orders;
create trigger email_payment_received
  after update of status on public.pay_orders
  for each row
  when (new.status = 'paid' and old.status is distinct from 'paid')
  execute function public.notify_owner();

-- New tables in this project start closed. Open them column by column, like the rest of the schema.
-- (Added 15 Dec 2026 after "permission denied for table pay_links" in admin.)
grant select on public.pay_links to authenticated;
grant insert (title, amount, email, name, phone, td_months, note) on public.pay_links to authenticated;
grant update (status) on public.pay_links to authenticated;
grant select on public.pay_orders to authenticated;
grant select on public.biz_settings to authenticated;
grant update (legal_name, address, state, gstin, email, phone, updated_at) on public.biz_settings to authenticated;
grant select, insert, update on public.pay_orders to service_role;
grant select on public.pay_links to service_role;
grant select on public.biz_settings to service_role;
