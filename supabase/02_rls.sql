-- ============================================================
-- Biswas Agro — Row Level Security
-- 02_rls.sql  ·  Run this SECOND in Supabase SQL Editor
--
-- Security model:
--   * anon (no login)        -> NO access at all
--   * admin                  -> full read/write on farm_records
--   * approved investor      -> read-only on farm_records
--   * unapproved signup      -> NO farm data (public signup alone
--                               must never expose the accounts)
--   * profiles               -> users read their own row; admins read all
-- The anon key in the frontend is safe ONLY because these policies exist.
-- Never put the service_role key in the frontend or in Vercel env vars
-- prefixed with VITE_.
-- ============================================================

alter table public.farm_records enable row level security;
alter table public.profiles     enable row level security;

-- For databases created before the approval gate existed:
alter table public.profiles add column if not exists approved boolean not null default false;

-- Approve an investor after they sign up (run in SQL Editor):
--   update public.profiles set approved = true where email = 'investor@example.com';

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
-- Helper: approved investor (admins always pass via is_admin()).
create or replace function public.is_approved()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and (approved or role = 'admin')
  );
$$;

drop policy if exists "farm_records_select_authenticated" on public.farm_records;
create policy "farm_records_select_authenticated"
  on public.farm_records
  for select
  to authenticated
  using (public.is_admin() or public.is_approved());
  -- ^ a random Google signup reads NOTHING until the owner approves
  --   their profile row (approved = true).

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
  with check (
    id = auth.uid()
    and role = (select role from public.profiles where id = auth.uid())
    and approved = (select approved from public.profiles where id = auth.uid())
    and investor_id is not distinct from (select investor_id from public.profiles where id = auth.uid())
  );
  -- ^ users can edit their name, but cannot promote themselves to
  --   admin, approve themselves, or re-link their investor record

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all"
  on public.profiles
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
