-- Your Social Dost: let the owner open /admin with "Continue with Google" as well as the password
-- Run once in Supabase → SQL Editor. Safe to run again.
-- Edits public.is_admin() in place: the owner's Gmail check stays exactly as it is;
-- only the list of accepted login methods grows from password to password + Google (oauth).

do $$
declare
  d   text := pg_get_functiondef('public.is_admin()'::regprocedure);
  v_old text := $q$a ->> 'method' = 'password'$q$;
  v_new text := $q$a ->> 'method' in ('password', 'oauth')$q$;
begin
  if position(v_new in d) > 0 then
    raise notice 'Already accepts Google logins, nothing to change.';
  elsif position(v_old in d) = 0 then
    raise exception 'is_admin() looks different than expected, not changed.';
  else
    execute replace(d, v_old, v_new);
  end if;
end $$;

-- Check: should mention both password and oauth
select position('oauth' in pg_get_functiondef('public.is_admin()'::regprocedure)) > 0 as accepts_google,
       position('password' in pg_get_functiondef('public.is_admin()'::regprocedure)) > 0 as accepts_password;
