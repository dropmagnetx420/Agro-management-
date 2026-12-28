-- Biswas Agro — 01 schema. Run in Supabase SQL Editor, in order 01 -> 04.
create extension if not exists pgcrypto;

-- One row per farm record. module = cattle/poultry/income/... (see src/lib/entities.ts)
-- data = the full record as JSONB. Settings live as module='_settings'.
create table if not exists public.farm_records (
  id uuid primary key,
  module text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists farm_records_module_idx on public.farm_records (module);
create index if not exists farm_records_data_date_idx on public.farm_records ((data->>'date'));

-- People allowed in. Admins can write; approved investors can read.
create table if not exists public.app_admins (
  email text primary key,
  created_at timestamptz not null default now()
);
create table if not exists public.approved_investors (
  email text primary key,
  name text,
  created_at timestamptz not null default now()
);

-- >>> EDIT THIS: put the owner/admin Gmail here <<<
insert into public.app_admins (email) values ('owner@gmail.com')
on conflict (email) do nothing;

-- Approve an investor like this (uncomment + edit):
-- insert into public.approved_investors (email, name) values ('investor@gmail.com', 'Investor Name')
-- on conflict (email) do nothing;
