-- Apply before publishing the Academy bundle. Existing rows retain their original clock provenance.
-- DOWN (first preserve any charts created with the new clock choices).
--   begin;
--   lock table public.bazi_charts in access exclusive mode;
--   do $bazi_down$ begin if exists (select 1 from public.bazi_charts where birth_clock_kind is not null) then raise exception 'Preserve charts with recorded precision before rolling back'; end if; end $bazi_down$;
--   alter table public.bazi_charts drop constraint bazi_clock_shape,
--     drop column birth_clock_kind, drop column birth_start_minute, drop column birth_end_minute, drop column birth_utc_offset_seconds,
--     alter column birth_hour set not null, alter column birth_minute set not null,
--     alter column year_stem set not null, alter column year_branch set not null,
--     alter column month_stem set not null, alter column month_branch set not null,
--     alter column day_stem set not null, alter column day_branch set not null,
--     alter column hour_stem set not null, alter column hour_branch set not null;
--   commit;

alter table public.bazi_charts
  add column if not exists birth_clock_kind text,
  add column if not exists birth_start_minute smallint check (birth_start_minute between 0 and 1439),
  add column if not exists birth_end_minute smallint check (birth_end_minute between 0 and 1439),
  add column if not exists birth_utc_offset_seconds integer check (abs(birth_utc_offset_seconds::bigint) <= 86400),
  alter column birth_hour drop not null,
  alter column birth_minute drop not null,
  alter column year_stem drop not null,
  alter column year_branch drop not null,
  alter column month_stem drop not null,
  alter column month_branch drop not null,
  alter column day_stem drop not null,
  alter column day_branch drop not null,
  alter column hour_stem drop not null,
  alter column hour_branch drop not null,
  drop constraint if exists bazi_clock_shape,
  add constraint bazi_clock_shape check (
    case when birth_clock_kind is null or birth_clock_kind = 'exact' then
      birth_hour is not null and birth_minute is not null and birth_start_minute is null and birth_end_minute is null
      and ((birth_clock_kind is null) = (birth_utc_offset_seconds is null))
      and num_nonnulls(year_stem, year_branch, month_stem, month_branch, day_stem, day_branch, hour_stem, hour_branch) = 8
    when birth_clock_kind in ('unknown', 'range') then
      birth_hour is null and birth_minute is null and birth_utc_offset_seconds is null
      and (birth_start_minute is not null) = (birth_clock_kind = 'range')
      and (birth_end_minute is not null) = (birth_clock_kind = 'range')
    else false end
  );

-- Verify the four birth clock columns and their check constraint.
-- select pg_get_constraintdef(oid) from pg_constraint where conname = 'bazi_clock_shape';
