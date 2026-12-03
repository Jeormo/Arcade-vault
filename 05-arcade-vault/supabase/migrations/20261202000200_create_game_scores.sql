create table public.game_scores (
  game_id text not null references public.games (id),
  user_id uuid not null references auth.users (id) on delete cascade,
  score integer not null check (score >= 0),
  display_name text not null check (char_length(display_name) between 1 and 14),
  achieved_at timestamptz not null default statement_timestamp(),
  primary key (game_id, user_id)
);

alter table public.game_scores enable row level security;
revoke all on table public.game_scores from public, anon, authenticated;

create index game_scores_ranking_idx
  on public.game_scores (game_id, score desc, achieved_at, user_id);
create index game_scores_recent_idx
  on public.game_scores (achieved_at desc, game_id, user_id);
create index game_scores_user_idx on public.game_scores (user_id);

create function public.get_game_ranking(p_game_id text)
returns table (
  rank bigint, game_id text, display_name text, score integer, achieved_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select row_number() over ranking_order, s.game_id, s.display_name, s.score, s.achieved_at
  from public.game_scores as s
  where s.game_id = p_game_id
  window ranking_order as (order by s.score desc, s.achieved_at, s.user_id)
  order by s.score desc, s.achieved_at, s.user_id;
$$;

create function public.get_recent_game_scores()
returns table (
  game_id text, game_title text, display_name text, score integer, achieved_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.game_id, g.title, s.display_name, s.score, s.achieved_at
  from public.game_scores as s
  join public.games as g on g.id = s.game_id
  order by s.achieved_at desc, s.game_id, s.user_id;
$$;

create function public.get_my_game_score(p_game_id text)
returns table (
  rank bigint, game_id text, display_name text, score integer, achieved_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select 1 + (
    select count(*)
    from public.game_scores as better
    where better.game_id = s.game_id
      and (
        better.score > s.score
        or (better.score = s.score
            and (better.achieved_at, better.user_id) < (s.achieved_at, s.user_id))
      )
  ), s.game_id, s.display_name, s.score, s.achieved_at
  from public.game_scores as s
  where s.game_id = p_game_id and s.user_id = auth.uid();
$$;

create function public.publish_game_score(p_game_id text, p_score integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid := auth.uid();
  account_alias text;
begin
  if account_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_score is null or p_score < 0 then
    raise exception 'Invalid score' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.games as g where g.id = p_game_id and g.ranking_enabled
  ) then
    raise exception 'This game does not accept scores' using errcode = '22023';
  end if;

  select upper(regexp_replace(u.raw_user_meta_data ->> 'display_name',
                              '^[[:space:]]+|[[:space:]]+$', '', 'g'))
    into account_alias
    from auth.users as u
    where u.id = account_id
      and jsonb_typeof(u.raw_user_meta_data -> 'display_name') = 'string';

  if account_alias is null or char_length(account_alias) not between 1 and 14 then
    account_alias := 'JUGADOR';
  end if;

  insert into public.game_scores as current_score (game_id, user_id, score, display_name)
  values (p_game_id, account_id, p_score, account_alias)
  on conflict (game_id, user_id) do update
    set score = excluded.score,
        display_name = excluded.display_name,
        achieved_at = excluded.achieved_at
    where current_score.score < excluded.score;

  return found;
end;
$$;

revoke all on function public.get_game_ranking(text),
  public.get_recent_game_scores(), public.get_my_game_score(text),
  public.publish_game_score(text, integer) from public, anon, authenticated;

grant execute on function public.get_game_ranking(text),
  public.get_recent_game_scores() to anon, authenticated;

grant execute on function public.get_my_game_score(text),
  public.publish_game_score(text, integer) to authenticated;
