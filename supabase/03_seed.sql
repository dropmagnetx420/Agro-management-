-- ============================================================
-- Biswas Agro — Optional starter seed
-- 03_seed.sql  ·  Run this THIRD (optional)
--
-- The app already ships with rich demo data in the browser and can
-- push it to Supabase from Settings -> "Push to Supabase".
-- This file only adds a couple of starter rows so you can confirm
-- the table + RLS work from the SQL editor. Safe to skip.
-- ============================================================

insert into public.farm_records (entity, data) values
  ('cattle', jsonb_build_object(
     'id', gen_random_uuid()::text,
     'name', 'লালী', 'tag', 'BA-101',
     'breed', 'Holstein Friesian ক্রস',
     'weightKg', 460, 'milkPerDay', 16, 'status', 'milking')),
  ('inventory', jsonb_build_object(
     'id', gen_random_uuid()::text,
     'item', 'ডেইরি ফিড (গরু)', 'category', 'feed',
     'stock', 1450, 'unit', 'kg', 'reorderLevel', 500))
on conflict (id) do nothing;

-- Quick check (should return rows above):
-- select entity, data ->> 'name' as name, data ->> 'item' as item
-- from public.farm_records order by created_at desc limit 10;
