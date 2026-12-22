-- Customer packages: what each customer is running, its price and how long it is valid.
-- Shown on /login after a customer logs in. Run once, after supabase-payments.sql.
--
-- * A package is added by itself when an order becomes Paid, In progress or Delivered.
-- * "1 month" / "3 months" plans get an end date. One-off work (landing page, logo) has none.
-- * Paying again for a package that is still running adds the time on top.
-- * TickDost and PingDost keep their own access tables; my_packages() reads them too.
-- * The owner can add, extend or stop any package in /admin.

create table if not exists public.customer_packages (
  id bigint generated always as identity primary key,
  email text not null check (email = lower(email) and email ~ '^\S+@\S+\.\S+$'),
  product_id text not null check (length(product_id) between 1 and 40),
  name text not null check (length(name) between 2 and 120),
  plan text check (length(plan) <= 60),
  price integer check (price between 0 and 10000000),
  kind text not null default 'plan' check (kind in ('plan','project')),
  status text not null default 'active' check (status in ('active','delivered','stopped')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz check (ends_at is null or ends_at >= starts_at),
  order_ids bigint[] not null default '{}',
  note text check (length(note) <= 500),          -- for the owner only, never shown to the customer
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists customer_packages_email_idx on public.customer_packages (email);
create index if not exists customer_packages_orders_idx on public.customer_packages using gin (order_ids);
alter table public.customer_packages enable row level security;
-- Customers never read this table directly (it holds the owner's notes); they use my_packages().
create policy "Owner manages customer packages" on public.customer_packages
  for all using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.customer_packages to authenticated;

-- What the customer pays for each app. Empty = use their last paid payment link.
alter table public.td_access add column if not exists price integer check (price >= 0);
alter table public.pd_access add column if not exists price integer check (price >= 0);

create or replace function public.packages_from_order()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_email text; i jsonb; v_id text; v_name text; v_plan text; v_qty int; v_price int; v_months int; v_row bigint;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;

  if new.status = 'Cancelled' then
    -- A renewal shares its row with earlier orders, so only packages made by this order alone are stopped.
    update public.customer_packages set status = 'stopped', updated_at = now()
     where order_ids = array[new.id] and status = 'active';
    return new;
  end if;
  if new.status not in ('Paid','In progress','Delivered') then return new; end if;

  if not exists (select 1 from public.customer_packages where new.id = any(order_ids)) then
    select lower(u.email) into v_email from auth.users u where u.id = new.user_id;
    if v_email is null then select lower(p.email) into v_email from public.pay_orders p where p.id = new.pay_order_id; end if;
    if v_email ~ '^\S+@\S+\.\S+$' then
      for i in select * from jsonb_array_elements(case when jsonb_typeof(new.items) = 'array' then new.items else '[]'::jsonb end) loop
        v_id := left(coalesce(i ->> 'id', ''), 40); v_name := left(coalesce(i ->> 'name', ''), 120); v_plan := left(coalesce(i ->> 'plan', ''), 60);
        continue when v_id in ('', 'tickdost', 'pingdost') or length(v_name) < 2;
        v_qty := case when i ->> 'qty' ~ '^\d{1,3}$' then greatest(1, (i ->> 'qty')::int) else 1 end;
        v_price := case when i ->> 'price' ~ '^\d{1,7}$' then least((i ->> 'price')::bigint * v_qty, 10000000)::int end;
        v_months := (substring(v_plan from '^(\d{1,2}) months?$'))::int * v_qty;
        if v_months is null then
          insert into public.customer_packages (email, product_id, name, plan, price, kind, order_ids)
          values (v_email, v_id, v_name, v_plan || case when v_qty > 1 then ' × ' || v_qty else '' end, v_price,
                  case when v_plan = 'Lifetime' then 'plan' else 'project' end, array[new.id]);
        else
          v_row := null;
          select c.id into v_row from public.customer_packages c
           where c.email = v_email and c.product_id = v_id and c.kind = 'plan' and c.status = 'active' and c.ends_at > now()
           order by c.ends_at desc limit 1 for update;
          if v_row is null then
            insert into public.customer_packages (email, product_id, name, plan, price, ends_at, order_ids)
            values (v_email, v_id, v_name, v_plan, v_price, now() + make_interval(months => v_months), array[new.id]);
          else
            update public.customer_packages set ends_at = ends_at + make_interval(months => v_months), plan = v_plan, name = v_name,
                   price = v_price, order_ids = order_ids || new.id, updated_at = now() where id = v_row;
          end if;
        end if;
      end loop;
    end if;
  end if;

  if new.status = 'Delivered' then
    update public.customer_packages set status = 'delivered', updated_at = now()
     where new.id = any(order_ids) and kind = 'project' and status = 'active';
  end if;
  return new;
end $$;
revoke all on function public.packages_from_order() from public, anon, authenticated;
drop trigger if exists packages_from_order on public.orders;
create trigger packages_from_order after insert or update of status on public.orders
  for each row execute function public.packages_from_order();

-- When a TickDost payment link is paid, that becomes the price the customer sees.
create or replace function public.td_price_from_link()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  update public.td_access set price = new.amount where email = lower(new.email);
  return new;
end $$;
revoke all on function public.td_price_from_link() from public, anon, authenticated;
drop trigger if exists td_price_from_link on public.pay_links;
create trigger td_price_from_link after update of status on public.pay_links
  for each row when (new.status = 'paid' and old.status is distinct from 'paid' and new.td_months is not null)
  execute function public.td_price_from_link();

-- The logged-in customer's own packages, matched by their verified login email. Takes no input on purpose.
create or replace function public.my_packages()
returns table (product_id text, name text, plan text, price integer, kind text, status text, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public, auth
as $$
  with me as (select lower(u.email) as email from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null)
  select c.product_id, c.name, c.plan, c.price, c.kind, c.status, c.starts_at, c.ends_at
    from public.customer_packages c join me on me.email = c.email
  union all
  select 'tickdost', 'TickDost', a.plan,
         coalesce(a.price, (select l.amount from public.pay_links l where lower(l.email) = a.email and l.status = 'paid' and l.td_months is not null order by l.paid_at desc limit 1)),
         'plan', 'active', a.active_until - make_interval(months => (substring(a.plan from '^(\d{1,2}) month'))::int), a.active_until
    from public.td_access a join me on me.email = a.email
  union all
  select 'pingdost', 'PingDost', a.plan, a.price, 'plan', 'active',
         a.active_until - make_interval(months => (substring(a.plan from '^(\d{1,2}) month'))::int), a.active_until
    from public.pd_access a join me on me.email = a.email;
$$;
revoke all on function public.my_packages() from public, anon;
grant execute on function public.my_packages() to authenticated;

-- Owner: every customer's packages in one list, for /admin.
create or replace function public.admin_packages()
returns table (id bigint, email text, product_id text, name text, plan text, price integer, kind text, status text, starts_at timestamptz, ends_at timestamptz, note text, updated_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
    select c.id, c.email, c.product_id, c.name, c.plan, c.price, c.kind, c.status, c.starts_at, c.ends_at, c.note, c.updated_at from public.customer_packages c
    union all
    select null::bigint, a.email, 'tickdost', 'TickDost', a.plan,
           coalesce(a.price, (select l.amount from public.pay_links l where lower(l.email) = a.email and l.status = 'paid' and l.td_months is not null order by l.paid_at desc limit 1)),
           'plan', 'active', null::timestamptz, a.active_until, a.note, a.updated_at from public.td_access a
    union all
    select null::bigint, a.email, 'pingdost', 'PingDost', a.plan, a.price, 'plan', 'active', null::timestamptz, a.active_until, a.note, a.updated_at from public.pd_access a;
end $$;
revoke all on function public.admin_packages() from public, anon;
grant execute on function public.admin_packages() to authenticated;

-- Owner: set a customer's TickDost or PingDost plan, end date and price. This also switches access on until that date.
create or replace function public.admin_app_set(p_app text, p_email text, p_plan text, p_until timestamptz, p_price integer, p_note text default null)
returns void language plpgsql security definer set search_path = public
as $$
declare v_email text := lower(trim(p_email)); v_note text := coalesce(nullif(trim(p_note), ''), 'Set by owner');
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if v_email !~ '^\S+@\S+\.\S+$' then raise exception 'Enter a valid email'; end if;
  if p_app = 'tickdost' then
    insert into public.td_access (email, plan, active_until, price, note, updated_at) values (v_email, p_plan, p_until, p_price, v_note, now())
    on conflict (email) do update set plan = excluded.plan, active_until = excluded.active_until, price = excluded.price, note = excluded.note, updated_at = now();
  elsif p_app = 'pingdost' then
    insert into public.pd_access (email, plan, active_until, price, note, updated_at) values (v_email, p_plan, p_until, p_price, v_note, now())
    on conflict (email) do update set plan = excluded.plan, active_until = excluded.active_until, price = excluded.price, note = excluded.note, updated_at = now();
  else raise exception 'Unknown app'; end if;
end $$;
revoke all on function public.admin_app_set(text, text, text, timestamptz, integer, text) from public, anon;
grant execute on function public.admin_app_set(text, text, text, timestamptz, integer, text) to authenticated;
