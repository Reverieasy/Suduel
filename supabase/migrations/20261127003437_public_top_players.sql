-- Public, read-only top 10 for the landing page "High Scores" section.
-- Exposes only username + rating, and only for players with at least one ranked series.
-- SECURITY DEFINER so anon visitors can read it without opening player_ratings or profiles RLS.
create or replace function public.public_top_players()
returns table (username text, rating integer)
language sql
stable
security definer
set search_path = ''
as $$
  select p.username, r.rating::int as rating
  from public.player_ratings r
  join public.profiles p on p.id = r.user_id
  where r.ranked_matches > 0
    and p.username is not null
  order by r.rating desc, r.ranked_matches desc, p.username
  limit 10
$$;

revoke all on function public.public_top_players() from public;
grant execute on function public.public_top_players() to anon, authenticated;
