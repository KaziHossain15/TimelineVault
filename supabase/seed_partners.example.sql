-- Run once by hand in the dashboard SQL editor after creating both accounts
-- (Authentication -> Users -> Add user, with "Auto Confirm User" checked).
-- Do NOT commit a copy with real values; supabase/seed_partners.sql is gitignored.

insert into public.partners (user_id, display_name)
select id, 'PARTNER_A_NAME' from auth.users where email = 'partner-a@example.com'
on conflict (user_id) do update set display_name = excluded.display_name;

insert into public.partners (user_id, display_name)
select id, 'PARTNER_B_NAME' from auth.users where email = 'partner-b@example.com'
on conflict (user_id) do update set display_name = excluded.display_name;

-- Should return exactly 2 rows.
select user_id, display_name from public.partners;
