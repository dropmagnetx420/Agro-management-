-- ============================================================
-- Biswas Agro — Farm Management & Investor Platform
-- 01_schema.sql  ·  Run this FIRST in Supabase SQL Editor
-- ============================================================

create extension if not exists pgcrypto;

-- Generic record store: every app module (cattle, poultry, income,
-- expenses, investors, investments, distributions, ...) saves rows here.
-- `entity` = module key, `data` = the full record as JSON.
create table if not exists public.farm_records (
  id          uuid primary key default gen_random_uuid(),
  entity      text not null,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists farm_records_entity_idx
  on public.farm_records (entity);

create index if not exists farm_records_entity_updated_idx
  on public.farm_records (entity, updated_at desc);

-- Optional: index a date inside the JSON for fast month queries
create index if not exists farm_records_data_date_idx
  on public.farm_records ((data ->> 'date'));

-- Keep updated_at fresh on every change
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists farm_records_touch on public.farm_records;
create trigger farm_records_touch
  before update on public.farm_records
  for each row execute function public.touch_updated_at();

-- User profiles: one row per Supabase Auth user, carries the role.
-- role = 'admin' (full access) or 'investor' (read-only + own payouts)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text,
  role        text not null default 'investor'
              check (role in ('admin', 'investor')),
  investor_id uuid,  -- links an auth user to their investor record id
  approved    boolean not null default false,  -- admin approves investors before they can read farm data
  avatar_url  text,  -- user's own profile picture (see 04_avatar.sql)
  created_at  timestamptz not null default now()
);

-- Auto-create a profile when a new auth user signs up.
-- The FIRST user you create should be promoted to admin manually:
--   update public.profiles set role = 'admin' where email = 'you@example.com';
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
