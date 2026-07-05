-- =========================================================================
-- HOW TO CREATE YOUR TWO ACCOUNTS (Tarun = admin, Sarbani = member)
-- =========================================================================
--
-- Do NOT insert passwords via SQL — Supabase Auth handles password
-- hashing securely for you. Instead:
--
-- 1. In Supabase: Authentication -> Users -> "Add user" -> "Create new user"
--    - Email: tarun@example.com  (use a real email you can access)
--    - Password: set it yourself here
--    - Tick "Auto Confirm User" so you don't need to verify by email
--    Repeat for Sarbani with her own email + password.
--
-- 2. Copy each user's UUID from the Users list (click the user to see it),
--    then run this query in the SQL Editor, replacing the UUIDs below:

insert into profiles (id, username, display_name, role) values
  ('PASTE_TARUN_UUID_HERE', 'Tarun', 'Tarun Maity', 'admin'),
  ('PASTE_SARBANI_UUID_HERE', 'Sarbani', 'Sarbani', 'member');

-- After this, both of you can log in at /login using the EMAIL and
-- PASSWORD you set in step 1 (not the username — Supabase Auth logs
-- in by email; the username is just a display label inside the app).
