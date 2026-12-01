-- Exercise the shipped policies through the same roles used by the app.
insert into auth.users values ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002');
set role authenticated;
set test.uid = '00000000-0000-4000-8000-000000000001';
insert into public.bazi_charts (label,birth_year,birth_month,birth_day,birth_hour,birth_minute,birth_zone,
  year_stem,year_branch,month_stem,month_branch,day_stem,day_branch,hour_stem,hour_branch)
  values ('Fixture',2000,1,1,1,0,'UTC',0,0,0,0,0,0,0,0);
insert into public.bazi_progress (lesson_id) values ('fixture');
insert into public.bazi_shares (chart_id,code,with_progress) values (1,'ABCDEFGHJK',true);
insert into public.bazi_progress_stamps (id,chart_id,movement_key,pillar_snapshot,transit_context)
  values ('00000000-0000-4000-8000-000000000003',1,1,'{}','{}');
insert into public.bazi_progress_stamps (id,chart_id,movement_key,pillar_snapshot,transit_context)
  values ('00000000-0000-4000-8000-000000000003',1,1,'{}','{}') on conflict (user_id,id) do nothing;
do $$ begin
  if (select count(*) from public.bazi_progress_stamps) <> 1 then raise exception 'Stamp retry failed'; end if;
end $$;
set test.uid = '00000000-0000-4000-8000-000000000002';
do $$ begin
  if exists (select from public.bazi_charts) then raise exception 'Unshared chart visible'; end if;
  if public.bazi_share_claim('ABCDEFGHJK') <> 1 then raise exception 'Share claim failed'; end if;
  if (select count(*) from public.bazi_charts) <> 1 or (select count(*) from public.bazi_progress) <> 1
    then raise exception 'Teacher cannot read shared chart and progress'; end if;
  if exists (select from public.bazi_progress_stamps) then raise exception 'Teacher can read private stamp'; end if;
  begin
    insert into public.bazi_progress_stamps (id,chart_id,movement_key,pillar_snapshot,transit_context)
      values ('00000000-0000-4000-8000-000000000004',1,1,'{}','{}');
    raise exception 'Non-owner could stamp chart';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
set role anon;
do $$ begin
  begin
    perform 1 from public.bazi_progress_stamps;
    raise exception 'Guest could read private stamps';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
delete from auth.users where id='00000000-0000-4000-8000-000000000001';
do $$ begin
  if exists (select from public.bazi_progress_stamps) or exists (select from public.bazi_shares)
    or exists (select from public.bazi_charts) or exists (select from public.bazi_progress)
    then raise exception 'Account deletion left records'; end if;
end $$;
