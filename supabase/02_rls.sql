-- Biswas Agro — 02 row level security (approved-investor gate).
-- A random Google signup can NOT read farm financials until the admin
-- adds their email to approved_investors. Only app_admins can write.

alter table public.farm_records enable row level security;
alter table public.app_admins enable row level security;
alter table public.approved_investors enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.app_admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.approved_investors
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists farm_records_read on public.farm_records;
create policy farm_records_read on public.farm_records
  for select to authenticated using (public.is_approved());

drop policy if exists farm_records_insert on public.farm_records;
create policy farm_records_insert on public.farm_records
  for insert to authenticated with check (public.is_admin());

drop policy if exists farm_records_update on public.farm_records;
create policy farm_records_update on public.farm_records
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists farm_records_delete on public.farm_records;
create policy farm_records_delete on public.farm_records
  for delete to authenticated using (public.is_admin());

-- Users may check their own approval row; only admins manage the lists.
drop policy if exists approved_self_read on public.approved_investors;
create policy approved_self_read on public.approved_investors
  for select to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')) or public.is_admin());

drop policy if exists approved_admin_write on public.approved_investors;
create policy approved_admin_write on public.approved_investors
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists admins_self_read on public.app_admins;
create policy admins_self_read on public.app_admins
  for select to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')));
