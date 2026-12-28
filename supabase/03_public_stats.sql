-- Biswas Agro — 03 public home-page stats (counts only, no money).
create or replace function public.public_farm_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'cattle',   (select count(*) from public.farm_records where module = 'cattle'
                 and coalesce(data->>'status','') not like '%বিক্রি%' and coalesce(data->>'status','') not like '%মারা%'),
    'poultry',  (select coalesce(sum(coalesce((data->>'alive')::numeric, (data->>'quantity')::numeric, 0)),0)
                 from public.farm_records where module = 'poultry'),
    'goats',    (select count(*) from public.farm_records where module = 'goats'
                 and coalesce(data->>'status','') not like '%বিক্রি%' and coalesce(data->>'status','') not like '%মারা%'),
    'ducks',    (select coalesce(sum(coalesce((data->>'alive')::numeric, (data->>'quantity')::numeric, 0)),0)
                 from public.farm_records where module = 'ducks'),
    'today_milk', (select coalesce(sum((data->>'quantity')::numeric),0) from public.farm_records
                 where module = 'production' and data->>'date' = to_char(now(), 'YYYY-MM-DD')
                 and coalesce(data->>'type','') like '%দুধ%'),
    'investors', (select count(*) from public.farm_records where module = 'investors')
  );
$$;
revoke all on function public.public_farm_stats() from public;
grant execute on function public.public_farm_stats() to anon, authenticated;
