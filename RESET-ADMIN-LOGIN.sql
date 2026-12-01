-- Pokreni JEDNOM u Supabase SQL Editor-u da vratis admin / 1111
create extension if not exists pgcrypto with schema extensions;

insert into public.cm_users(username, full_name, password_hash, role, active)
values (
  'admin',
  'Administrator',
  extensions.crypt('1111', extensions.gen_salt('bf')),
  'ADMIN',
  true
)
on conflict (username) do update
set
  full_name = excluded.full_name,
  password_hash = excluded.password_hash,
  role = 'ADMIN',
  active = true;
