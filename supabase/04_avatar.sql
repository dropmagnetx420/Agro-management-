-- ============================================================
-- Biswas Agro — Per-user profile picture
-- 04_avatar.sql  ·  Run this FOURTH in Supabase SQL Editor
--
-- Each logged-in user can change their OWN picture from the
-- profile page (upload is compressed in the browser, or an
-- https image link). It is stored in profiles.avatar_url.
-- The existing RLS policy "profiles_update_own_name" (02_rls.sql)
-- already lets a user update only their own row and blocks
-- changing role / approved / investor_id, so avatar updates
-- cannot be used to self-promote.
-- ============================================================

alter table public.profiles add column if not exists avatar_url text;

-- Optional safety cap: reject absurdly large avatar values
-- (compressed uploads are ~20-60 KB data URLs; links are short).
alter table public.profiles drop constraint if exists profiles_avatar_url_size;
alter table public.profiles
  add constraint profiles_avatar_url_size
  check (avatar_url is null or length(avatar_url) <= 400000);
