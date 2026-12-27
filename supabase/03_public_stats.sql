-- ============================================================
-- Biswas Agro — Public farm stats for the home page
-- 03_public_stats.sql  ·  Run this THIRD in Supabase SQL Editor
--
-- The public home page (no login) shows how many cows, chickens,
-- goats and ducks the farm has, today's milk/eggs and the investor
-- count. Those counts live in ONE row here.
--
-- Security model:
--   * anon (no login)  -> can SELECT this single stats row only
--   * admin            -> can INSERT/UPDATE it (app publishes on change)
--   * investor         -> read-only (same as anon for this table)
-- Financial records stay in farm_records, which anon cannot read
-- at all (see 02_rls.sql). Never put money figures in this table.
--
-- Admin identity: set VITE_ADMIN_EMAILS at deploy time to the
-- owner's Gmail. is_admin() below also accepts that email directly
-- from the auth JWT — replace the placeholder address with the
-- real admin Gmail before running, OR rely on profiles.role.
-- ============================================================

create table if not exists public.farm_public_stats (
  id         int primary key check (id = 1),
  stats      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.farm_public_stats enable row level security;

-- Extend is_admin(): profiles.role = 'admin' OR allowlisted email.
-- >>> Replace owner@gmail.com with the real admin Gmail. <<<
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select
    coalesce(auth.jwt() ->> 'email', '') in ('owner@gmail.com')
    or exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    );
$$;

drop policy if exists "public_stats_select_all" on public.farm_public_stats;
create policy "public_stats_select_all"
  on public.farm_public_stats
  for select
  to anon, authenticated
  using (true);  -- counts only; safe for the public home page

drop policy if exists "public_stats_insert_admin" on public.farm_public_stats;
create policy "public_stats_insert_admin"
  on public.farm_public_stats
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "public_stats_update_admin" on public.farm_public_stats;
create policy "public_stats_update_admin"
  on public.farm_public_stats
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No delete policy: the single stats row is never deleted.
