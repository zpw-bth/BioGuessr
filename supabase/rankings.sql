-- Global rankings for BioGuessr.
-- Run after schema.sql / online.sql / friends_daily.sql.
-- Safe to run again.

-- Online ELO leaderboard (profiles.score).
create or replace function public.score_leaderboard()
returns table (rank bigint, uid bigint, name text, score int)
language sql
security definer
set search_path = public
as $$
  select rank() over (order by score desc, updated_at asc) as rank,
         uid, name, score
  from public.profiles
  order by score desc, updated_at asc
  limit 50;
$$;

grant execute on function public.score_leaderboard() to anon, authenticated;

-- Best tower floor per player.
create table if not exists public.tower_scores (
  user_id uuid primary key references auth.users (id) on delete cascade,
  floor integer not null default 0,
  name text,
  uid bigint,
  updated_at timestamptz not null default now()
);

alter table public.tower_scores enable row level security;
revoke all on public.tower_scores from anon, authenticated;

create or replace function public.submit_tower_score(p_floor int)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  p public.profiles;
  best int;
  v int := greatest(0, least(coalesce(p_floor, 0), 100000));
begin
  if me is null then raise exception 'not logged in'; end if;
  select * into p from public.profiles where id = me;
  if p.id is null then raise exception 'profile not found'; end if;

  insert into public.tower_scores (user_id, floor, name, uid, updated_at)
  values (me, v, p.name, p.uid, now())
  on conflict (user_id) do update
    set floor = excluded.floor,
        name = excluded.name,
        uid = excluded.uid,
        updated_at = now()
    where excluded.floor > tower_scores.floor
  returning floor into best;

  if best is null then
    select floor into best from public.tower_scores where user_id = me;
  end if;
  return jsonb_build_object('ok', true, 'floor', coalesce(best, 0));
end;
$$;

create or replace function public.tower_leaderboard()
returns table (rank bigint, uid bigint, name text, floor int)
language sql
security definer
set search_path = public
as $$
  select rank() over (order by floor desc, updated_at asc) as rank,
         uid, name, floor
  from public.tower_scores
  order by floor desc, updated_at asc
  limit 50;
$$;

grant execute on function public.submit_tower_score(int) to authenticated;
grant execute on function public.tower_leaderboard() to anon, authenticated;
