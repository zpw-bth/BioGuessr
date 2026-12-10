-- Public avatars / titles / equipment and avatar-aware leaderboards.
-- Run after schema.sql / friends_daily.sql / rankings.sql.
-- Safe to run again.

create or replace function public.profile_user_json(p_state jsonb)
returns jsonb
language sql
immutable
as $$
  select case
    when p_state is null then '{}'::jsonb
    when jsonb_typeof(p_state -> 'bioguessr_user_v1') = 'string'
      then coalesce((nullif(p_state ->> 'bioguessr_user_v1', ''))::jsonb, '{}'::jsonb)
    else coalesce(p_state -> 'bioguessr_user_v1', '{}'::jsonb)
  end;
$$;

create or replace function public.profile_equipped_json(p_state jsonb)
returns jsonb
language sql
immutable
as $$
  select case
    when p_state is null then '[]'::jsonb
    when jsonb_typeof(p_state -> 'bioguessr_equipped_v1') = 'string'
      then coalesce((nullif(p_state ->> 'bioguessr_equipped_v1', ''))::jsonb, '[]'::jsonb)
    else coalesce(p_state -> 'bioguessr_equipped_v1', '[]'::jsonb)
  end;
$$;

grant execute on function public.profile_user_json(jsonb) to anon, authenticated;
grant execute on function public.profile_equipped_json(jsonb) to anon, authenticated;

-- Online ELO leaderboard, now with avatar/title.
drop function if exists public.score_leaderboard();
create function public.score_leaderboard()
returns table (rank bigint, uid bigint, name text, score int, avatar text, title text)
language sql
security definer
set search_path = public
as $$
  select rank() over (order by p.score desc, p.updated_at asc) as rank,
         p.uid, p.name, p.score,
         coalesce(public.profile_user_json(p.state) ->> 'avatar', '')::text,
         coalesce(public.profile_user_json(p.state) ->> 'title', '')::text
  from public.profiles p
  order by p.score desc, p.updated_at asc
  limit 50;
$$;

grant execute on function public.score_leaderboard() to anon, authenticated;

-- Daily leaderboard, joined to profiles for avatar/title.
drop function if exists public.daily_leaderboard(date);
create function public.daily_leaderboard(p_day date)
returns table (rank bigint, uid bigint, name text, score int, avatar text, title text)
language sql
security definer
set search_path = public
as $$
  select rank() over (order by d.score desc, d.updated_at asc) as rank,
         d.uid, coalesce(p.name, d.name), d.score,
         coalesce(public.profile_user_json(p.state) ->> 'avatar', '')::text,
         coalesce(public.profile_user_json(p.state) ->> 'title', '')::text
  from public.daily_scores d
  left join public.profiles p on p.id = d.user_id
  where d.day = p_day
  order by d.score desc, d.updated_at asc
  limit 50;
$$;

grant execute on function public.daily_leaderboard(date) to anon, authenticated;

-- Tower leaderboard, joined to profiles for avatar/title.
drop function if exists public.tower_leaderboard();
create function public.tower_leaderboard()
returns table (rank bigint, uid bigint, name text, floor int, avatar text, title text)
language sql
security definer
set search_path = public
as $$
  select rank() over (order by t.floor desc, t.updated_at asc) as rank,
         t.uid, coalesce(p.name, t.name), t.floor,
         coalesce(public.profile_user_json(p.state) ->> 'avatar', '')::text,
         coalesce(public.profile_user_json(p.state) ->> 'title', '')::text
  from public.tower_scores t
  left join public.profiles p on p.id = t.user_id
  order by t.floor desc, t.updated_at asc
  limit 50;
$$;

grant execute on function public.tower_leaderboard() to anon, authenticated;

-- Public profile: only the fields another player is allowed to see.
create or replace function public.public_profile(p_uid bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.profiles;
  u jsonb;
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  select * into p from public.profiles where uid = p_uid;
  if p.id is null then return null; end if;
  u := public.profile_user_json(p.state);
  return jsonb_build_object(
    'uid', p.uid,
    'name', p.name,
    'score', p.score,
    'role', p.role,
    'avatar', coalesce(u ->> 'avatar', ''),
    'title', coalesce(u ->> 'title', ''),
    'equipped', public.profile_equipped_json(p.state)
  );
end;
$$;

grant execute on function public.public_profile(bigint) to authenticated;

-- Friend search result with avatar/title.
create or replace function public.find_user_by_uid(p_uid bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  p public.profiles;
  u jsonb;
begin
  if me is null then raise exception 'not logged in'; end if;
  if p_uid = (select uid from public.profiles where id = me) then return null; end if;
  select * into p from public.profiles where uid = p_uid;
  if p.id is null then return null; end if;
  u := public.profile_user_json(p.state);
  return jsonb_build_object(
    'uid', p.uid, 'name', p.name, 'score', p.score,
    'avatar', coalesce(u ->> 'avatar', ''),
    'title', coalesce(u ->> 'title', '')
  );
end;
$$;

grant execute on function public.find_user_by_uid(bigint) to authenticated;

-- Friend overview with avatar/title/score.
create or replace function public.friend_overview()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  friends jsonb;
  requests jsonb;
begin
  if me is null then raise exception 'not logged in'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'uid', p.uid, 'name', p.name, 'score', p.score,
           'avatar', coalesce(public.profile_user_json(p.state) ->> 'avatar', ''),
           'title', coalesce(public.profile_user_json(p.state) ->> 'title', ''),
           'since', f.updated_at
         ) order by f.updated_at desc), '[]'::jsonb)
    into friends
    from public.friend_requests f
    join public.profiles p on p.id = case when f.from_id = me then f.to_id else f.from_id end
   where f.status = 'accepted' and (f.from_id = me or f.to_id = me);

  select coalesce(jsonb_agg(jsonb_build_object(
           'uid', p.uid, 'name', p.name, 'score', p.score,
           'avatar', coalesce(public.profile_user_json(p.state) ->> 'avatar', ''),
           'title', coalesce(public.profile_user_json(p.state) ->> 'title', ''),
           'created_at', f.created_at
         ) order by f.created_at desc), '[]'::jsonb)
    into requests
    from public.friend_requests f
    join public.profiles p on p.id = f.from_id
   where f.to_id = me and f.status = 'pending';

  return jsonb_build_object('friends', friends, 'requests', requests);
end;
$$;

grant execute on function public.friend_overview() to authenticated;
