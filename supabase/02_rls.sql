-- ============================================================
-- Biswas Agro — Row Level Security
-- 02_rls.sql  ·  Run this SECOND in Supabase SQL Editor
--
-- Security model:
--   * anon (no login)        -> NO access at all
--   * admin                  -> full read/write on farm_records
--   * investor               -> read-only on farm_records
--   * profiles               -> users read their own row; admins read all
-- The anon key in the frontend is safe ONLY because these policies exist.
-- Never put the service_role key in the frontend or in Vercel env vars
-- prefixed with VITE_.
-- ============================================================

alter table public.farm_records enable row level security;
alter table public.profiles     enable row level security;

-- Helper: is the current auth user an admin?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------- farm_records ----------
drop policy if exists "farm_records_select_authenticated" on public.farm_records;
create policy "farm_records_select_authenticated"
  on public.farm_records
  for select
  to authenticated
  using (true);  -- admins and investors can read (investor UI is read-only)

drop policy if exists "farm_records_insert_admin" on public.farm_records;
create policy "farm_records_insert_admin"
  on public.farm_records
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "farm_records_update_admin" on public.farm_records;
create policy "farm_records_update_admin"
  on public.farm_records
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "farm_records_delete_admin" on public.farm_records;
create policy "farm_records_delete_admin"
  on public.farm_records
  for delete
  to authenticated
  using (public.is_admin());

-- ---------- profiles ----------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_name" on public.profiles;
create policy "profiles_update_own_name"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
  -- ^ users can edit their profile but cannot promote themselves to admin

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all"
  on public.profiles
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
