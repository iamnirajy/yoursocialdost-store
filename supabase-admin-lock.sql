-- Your Social Dost: lock the admin data to the owner's Gmail + password
-- Run once in Supabase → SQL Editor. Safe to run again.
-- After this, admin data (bookings, enquiries, all orders, customers, bot stats) only opens for
-- yoursocialdost@gmail.com AND only in a session that was started with the password in the last 7 days.
-- Logging in with just an email code (the store's customer login) never opens admin data.

create or replace function public.is_admin() returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'yoursocialdost@gmail.com'
     and exists (
       select 1
       from jsonb_array_elements(case when jsonb_typeof(auth.jwt() -> 'amr') = 'array'
                                      then auth.jwt() -> 'amr' else '[]'::jsonb end) as a
       where a ->> 'method' = 'password'
         and (a ->> 'timestamp')::numeric > extract(epoch from now()) - 7 * 86400
     )
$$;

-- Bookings used their own email-only check; point them at the same lock
drop policy if exists "Owner reads bookings" on public.bookings;
create policy "Owner reads bookings" on public.bookings for select to authenticated
  using (public.is_admin());
drop policy if exists "Owner updates bookings" on public.bookings;
create policy "Owner updates bookings" on public.bookings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Check: any policy still using a bare email check (should return no rows)
select schemaname, tablename, policyname
from pg_policies
where (coalesce(qual, '') || coalesce(with_check, '')) ilike '%yoursocialdost@gmail.com%';
