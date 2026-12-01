-- Lesson completion may be shared with a teacher. Movement notes belong only to their author.
begin;
create table public.bazi_progress_stamps (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null,
  chart_id bigint not null references public.bazi_charts(id) on delete cascade,
  movement_key smallint not null check (movement_key between 1 and 8),
  pillar_snapshot jsonb not null check (jsonb_typeof(pillar_snapshot) = 'object'),
  transit_context jsonb not null check (jsonb_typeof(transit_context) = 'object'),
  note text check (length(note) <= 2000),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index bazi_progress_stamps_chart on public.bazi_progress_stamps(chart_id, created_at);
alter table public.bazi_progress_stamps enable row level security;
revoke all on public.bazi_progress_stamps from public, anon, authenticated;
grant select on public.bazi_progress_stamps to authenticated;
grant insert (id, chart_id, movement_key, pillar_snapshot, transit_context, note)
  on public.bazi_progress_stamps to authenticated;
-- Chart visibility includes the parent project's two-step sign-in policy.
create policy stamp_owner on public.bazi_progress_stamps for all to authenticated using (
  user_id = (select auth.uid()) and exists (
    select 1 from public.bazi_charts c where c.id = chart_id and c.user_id = (select auth.uid())
  )
);
commit;
