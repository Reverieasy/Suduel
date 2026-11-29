# Phase 4 proposal: ranked tiers, seasons, history, stats, rematch expiry, skins, shop

Status: **proposal only. Nothing below has been applied.** Written 2026-11-28 against project `curftgyefvgakxnmrqye`.

Everything ships as **one migration**: `supabase/migrations/20261129064951_phase4_ranked_seasons.sql`. Supabase runs a migration in a single transaction, so if any statement fails, none of it applies. The sections below are in file order. Each section gives the SQL, what changes for existing players, and how to roll it back.

## 0. What the database looks like today (read-only checks)

| | Today |
|---|---|
| Players | 11 `player_ratings` rows. Ratings 984–1032. Tiers stored: 7 Silver, 4 Bronze (old thresholds: Silver ≥900, Gold ≥1050, Platinum ≥1200, Diamond ≥1400, Master ≥1600, Legend ≥1800). Nobody is Master or Legend. |
| Ranked history | 12 finished `ranked_matches`, all with deltas, all with a season. Ranked series per player: 0 (4 players), 1 (3), 2 (2), 7 (1), 10 (1). |
| Rating code | `private.finalize_ranked_result` uses Elo with K=32 and symmetric deltas. Battle series results come in through the `battle_series` trigger, classic results through the `game_matches` trigger. |
| Seasons | 1 row, "Season 01", `active`, ends 2027-01-06. Allowed status values: `upcoming`, `active`, `finalized`. |
| Cosmetics | Board skins `classic` (already named "Classic Blue", the default), `mint`, `solar`, `carbon`. Only `classic` and the `rookie-solver` title are owned (11 owners each). |
| Rematch | `match_players.rematch` has no timestamp. 4 old rows are still `requested`. |
| `player_ratings.provisional_games` | Exists, always 0, never read. Left as is. |

> **Blocker found while checking:** the name-moderation migration is **not** on this project. `profiles.hidden_from_public` doesn't exist, there's no `suduel_username_status`, and `public_top_players` isn't filtered. The migration list ends at `public_top_players`. It may have been applied to another project, or rolled back. I haven't wired `hidden_from_public` into the leaderboard query: filtering on a column that doesn't exist would make every leaderboard request fail. Sections 3 and 4 below use `hidden_from_public`, so the moderation migration has to land first.

## Decisions I need from you (marked ❓ in the sections)

1. **Grandmaster minimum.** "Top 100" alone would make all 11 current players Grandmaster. Proposal: top 100 **and** rating ≥ 1700 (Diamond).
2. **Bronze divisions.** Bronze is 800 points wide, so it can't have three divisions of 100. Proposal: Bronze III 0–599, II 600–699, I 700–799. Every other tier is exactly 3 × 100. Diamond I is open-ended (1900+).
3. **Placement K-factor.** Proposal: K=48 during the 5 placement series, then K=32 as today. That means the two deltas in a match can differ when one player is placing. The other option is to keep K=32 throughout.
4. **Soft reset formula.** Proposal: halfway to 1200 (Gold II). For example 1000→1100, 1600→1400, 800→1000, 2000→1600. The target and factor are stored per season, so they can be tuned.
5. **Existing players and placements.** Proposal: credit past ranked series, so `placement_games = least(5, ranked_matches)`. That leaves 2 players ranked and 9 in placements (they show "Unranked · n/5").
6. **Rematch expiry window.** Proposal: 30 s, matching the countdown bar in frames 64/65. Accepting is also refused if the requester hasn't been seen for 15 s.
7. **Recent results for hidden accounts.** Proposal: `player_recent_results` still answers for `hidden_from_public` players, because their profile page stays reachable by link (your earlier rule). The alternative is to return nothing for them.

---

## 1. Tiers, divisions, Grandmaster

```sql
-- Pure maths in public so the player_ranks view (security_invoker) can call it.
create or replace function public.rank_tier_for(p_rating integer) returns text
language sql immutable set search_path = '' as $$
  select case when p_rating >= 1700 then 'Diamond' when p_rating >= 1400 then 'Platinum'
              when p_rating >= 1100 then 'Gold'    when p_rating >= 800  then 'Silver' else 'Bronze' end $$;

create or replace function public.tier_order(p_tier text) returns smallint
language sql immutable set search_path = '' as $$
  select (case p_tier when 'Bronze' then 1 when 'Silver' then 2 when 'Gold' then 3
                      when 'Platinum' then 4 when 'Diamond' then 5 else 0 end)::smallint $$;

-- III (lowest) → I. ❓ Bronze III = 0–599. A held tier (demotion shield) below its floor shows as III.
create or replace function public.rank_division_for(p_rating integer, p_tier text) returns smallint
language sql immutable set search_path = '' as $$
  select (3 - least(2, greatest(0, (p_rating - case p_tier when 'Bronze' then 500 when 'Silver' then 800
            when 'Gold' then 1100 when 'Platinum' then 1400 when 'Diamond' then 1700 else 0 end) / 100)))::smallint $$;

-- Existing callers keep using private.rank_tier.
create or replace function private.rank_tier(p_rating integer) returns text
language sql immutable set search_path = '' as $$ select public.rank_tier_for(p_rating) $$;

update public.player_ratings set rank_tier = public.rank_tier_for(rating);
alter table public.player_ratings drop constraint player_ratings_rank_tier_check,
  add constraint player_ratings_rank_tier_check check (rank_tier in ('Bronze','Silver','Gold','Platinum','Diamond'));

grant execute on function public.rank_tier_for(integer), public.tier_order(text), public.rank_division_for(integer, text) to anon, authenticated;
```

Grandmaster and Unranked are **worked out when read, not stored**. They depend on the whole ladder and on placements, so they live in the `player_ranks` view (created at the end of section 2, after the placement column exists).

**Existing players.** Ratings don't change. The stored tier is recalculated: all 11 players (984–1032) become **Silver** (I or II). The 4 "Bronze" rows were stale defaults. Master/Legend can't happen any more. Nobody has them today.

**Rollback.**
```sql
alter table public.player_ratings drop constraint player_ratings_rank_tier_check,
  add constraint player_ratings_rank_tier_check check (rank_tier in ('Bronze','Silver','Gold','Platinum','Diamond','Master','Legend'));
create or replace function private.rank_tier(p_rating integer) returns text language sql immutable set search_path = '' as $$
  select case when p_rating >= 1800 then 'Legend' when p_rating >= 1600 then 'Master' when p_rating >= 1400 then 'Diamond'
    when p_rating >= 1200 then 'Platinum' when p_rating >= 1050 then 'Gold' when p_rating >= 900 then 'Silver' else 'Bronze' end $$;
update public.player_ratings set rank_tier = private.rank_tier(rating);
drop function public.rank_division_for(integer, text), public.tier_order(text), public.rank_tier_for(integer);
```
(Drop `player_ranks` and the new `finalize_ranked_result` first. See section 2's rollback.)

---

## 2. Placements, demotion shield, season reset, season table

```sql
alter table public.player_ratings
  add column placement_games smallint not null default 0 check (placement_games between 0 and 5),
  add column shield_losses   smallint not null default 0 check (shield_losses between 0 and 2),
  add column shield_tier     text check (shield_tier in ('Bronze','Silver','Gold','Platinum','Diamond')),
  add column season_peak     integer  not null default 0;
-- ❓ credit past ranked series toward placements
update public.player_ratings set placement_games = least(5, ranked_matches), season_peak = rating;

alter table public.competitive_seasons
  add column reset_target integer not null default 1200,                                         -- ❓ Gold II
  add column reset_factor numeric not null default 0.5 check (reset_factor between 0 and 1);      -- ❓ halfway

create table public.player_season_results (
  season_id      uuid not null references public.competitive_seasons(id) on delete cascade,
  user_id        uuid not null references public.profiles(id) on delete cascade,
  final_rating   integer not null, peak_rating integer not null,
  final_tier     text not null,    final_division smallint,
  series_played  integer not null default 0,
  primary key (season_id, user_id));
alter table public.player_season_results enable row level security;
create policy season_results_public_read on public.player_season_results for select to authenticated using (true);
revoke all on public.player_season_results from anon, authenticated;
grant select on public.player_season_results to authenticated;

-- One player's side of a ranked result: rating, tier with shield, placements, peak, history row (section 3).
create or replace function private.apply_ranked_result(p_user uuid, p_opponent_rating integer, p_score numeric,
  p_ranked_match uuid, p_series uuid, p_season uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare r public.player_ratings; k integer; d integer; v_rating integer; computed text; held text;
        won boolean := p_score = 1; lost boolean := p_score = 0;
begin
  select * into r from public.player_ratings where user_id = p_user for update;
  k := case when r.placement_games < 5 then 48 else 32 end;                      -- ❓ placement K
  d := round(k * (p_score - 1 / (1 + power(10, (p_opponent_rating - r.rating) / 400.0))));
  v_rating := greatest(0, r.rating + d);
  computed := public.rank_tier_for(v_rating);
  if public.tier_order(computed) > public.tier_order(r.rank_tier) then
    r.shield_losses := 2; r.shield_tier := computed; held := computed;           -- promotion arms the shield
  elsif r.shield_losses > 0 and public.tier_order(computed) < public.tier_order(r.shield_tier) then
    held := r.shield_tier;                                                        -- below the floor, shield holds the tier
    if lost then r.shield_losses := r.shield_losses - 1; end if;
  else
    held := computed;
    if lost and r.shield_losses > 0 then r.shield_losses := r.shield_losses - 1; end if;
  end if;
  if r.shield_losses = 0 then r.shield_tier := null; end if;
  update public.player_ratings set rating = v_rating, rank_tier = held, shield_losses = r.shield_losses, shield_tier = r.shield_tier,
    placement_games = least(5, placement_games + 1), season_peak = greatest(season_peak, v_rating),
    ranked_matches = ranked_matches + 1,
    current_streak = case when won then current_streak + 1 else 0 end,
    best_streak = greatest(best_streak, case when won then current_streak + 1 else 0 end), updated_at = now()
  where user_id = p_user;
  insert into public.rating_history (user_id, season_id, ranked_match_id, series_id, rating, delta, tier, division)
  values (p_user, p_season, p_ranked_match, p_series, v_rating, v_rating - r.rating, held, public.rank_division_for(v_rating, held));
  return v_rating - r.rating;
end $$;

-- Same entry point and triggers as today. Only the maths moves into apply_ranked_result.
create or replace function private.finalize_ranked_result(p_room uuid, p_winner uuid, p_completed timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.ranked_matches; one_rating integer; two_rating integer; s1 numeric; d1 integer; d2 integer; v_series uuid;
begin
  select * into r from public.ranked_matches where room_id = p_room and status = 'active' for update;
  if not found then return; end if;
  perform 1 from public.player_ratings where user_id in (r.player_one, r.player_two) order by user_id for update;
  select rating into one_rating from public.player_ratings where user_id = r.player_one;
  select rating into two_rating from public.player_ratings where user_id = r.player_two;
  select series_id into v_series from public.game_matches where id = r.game_match_id;
  s1 := case when p_winner is null then .5 when p_winner = r.player_one then 1 else 0 end;
  d1 := private.apply_ranked_result(r.player_one, two_rating, s1,     r.id, v_series, r.season_id);
  d2 := private.apply_ranked_result(r.player_two, one_rating, 1 - s1, r.id, v_series, r.season_id);
  update public.ranked_matches set status = 'finished', winner_id = p_winner, draw = p_winner is null,
    player_one_delta = d1, player_two_delta = d2, completed_at = coalesce(p_completed, now()) where id = r.id and status = 'active';
  update public.ranked_queue set status = 'cancelled' where user_id in (r.player_one, r.player_two) and status <> 'queued';
end $$;

-- Ladder view: Unranked during placements, Grandmaster = top 100 placed AND ≥1700 (❓).
create or replace view public.player_ranks with (security_invoker = on) as
with placed as (
  select user_id, rank() over (order by rating desc) as pos from public.player_ratings where placement_games >= 5)
select r.user_id, r.rating, r.placement_games, p.pos as ladder_position,
  case when r.placement_games < 5 then 'Unranked'
       when p.pos <= 100 and r.rating >= 1700 then 'Grandmaster' else r.rank_tier end as tier,
  case when r.placement_games < 5 or (p.pos <= 100 and r.rating >= 1700) then null
       else public.rank_division_for(r.rating, r.rank_tier) end as division,
  r.shield_losses
from public.player_ratings r left join placed p using (user_id);
grant select on public.player_ranks to authenticated;

-- Run by hand from the SQL editor (not exposed to clients):
--   select private.start_season('Season 02', now(), now() + interval '8 weeks');
create or replace function private.start_season(p_name text, p_starts timestamptz, p_ends timestamptz) returns uuid
language plpgsql security definer set search_path = '' as $$
declare old public.competitive_seasons; v_new public.competitive_seasons;
begin
  select * into old from public.competitive_seasons where status = 'active' for update;
  if found then
    insert into public.player_season_results (season_id, user_id, final_rating, peak_rating, final_tier, final_division, series_played)
    select old.id, r.user_id, r.rating, greatest(r.season_peak, r.rating), k.tier, k.division,
           (select count(*) from public.rating_history h where h.user_id = r.user_id and h.season_id = old.id)
    from public.player_ratings r join public.player_ranks k using (user_id)
    on conflict do nothing;
    update public.competitive_seasons set status = 'finalized', ends_at = least(ends_at, now()) where id = old.id;
  end if;
  insert into public.competitive_seasons (name, starts_at, ends_at, status) values (p_name, p_starts, p_ends, 'active') returning * into v_new;
  update public.player_ratings set
    rating = greatest(0, round(rating - (rating - v_new.reset_target) * v_new.reset_factor))::integer,
    placement_games = 0, shield_losses = 0, shield_tier = null, current_streak = 0;
  update public.player_ratings set rank_tier = public.rank_tier_for(rating), season_peak = rating;
  return v_new.id;
end $$;
revoke all on function private.start_season(text, timestamptz, timestamptz), private.apply_ranked_result(uuid, integer, numeric, uuid, uuid, uuid) from public, anon, authenticated;
```

**Existing players.**
- No rating changes when the migration is applied. The reset only happens when you call `start_season`.
- With ❓5, the 2 players with 7 and 10 ranked series stay ranked. The other 9 show **Unranked · n/5** until they finish 5 series. Their rating still counts for matchmaking.
- From the next result on, placing players move with K=48 (❓3). Anyone who gets promoted is protected for their next 2 losses.
- Matchmaking, queue and result triggers are unchanged.

**Rollback.**
```sql
drop view public.player_ranks;
drop function private.start_season(text, timestamptz, timestamptz);
-- restore the previous finalize_ranked_result (K=32, symmetric) from 20261111060109_ranked_series_result_fix.sql
drop function private.apply_ranked_result(uuid, integer, numeric, uuid, uuid, uuid);
drop table public.player_season_results;
alter table public.competitive_seasons drop column reset_target, drop column reset_factor;
alter table public.player_ratings drop column placement_games, drop column shield_losses, drop column shield_tier, drop column season_peak;
```
Ratings changed by matches played after the migration stay as they are, which is correct.

---

## 3. Rating history → rank arrows, climbers, rating change on results

```sql
create table public.rating_history (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  season_id       uuid references public.competitive_seasons(id) on delete set null,
  ranked_match_id uuid references public.ranked_matches(id) on delete set null,
  series_id       uuid references public.battle_series(id) on delete set null,
  rating          integer not null check (rating >= 0),
  delta           integer not null,
  tier            text not null,
  division        smallint,
  created_at      timestamptz not null default now());
create index rating_history_user_time on public.rating_history (user_id, created_at desc);
create index rating_history_time on public.rating_history (created_at desc);
create unique index rating_history_one_per_match on public.rating_history (user_id, ranked_match_id) where ranked_match_id is not null;
alter table public.rating_history enable row level security;
create policy rating_history_public_read on public.rating_history for select to authenticated using (true);
revoke all on public.rating_history from anon, authenticated;
grant select on public.rating_history to authenticated;

-- Backfill the 12 finished matches. Rating after each match = today's rating minus all later deltas.
insert into public.rating_history (user_id, season_id, ranked_match_id, series_id, rating, delta, tier, division, created_at)
select user_id, season_id, id, series_id, rating_after, delta,
       public.rank_tier_for(rating_after), public.rank_division_for(rating_after, public.rank_tier_for(rating_after)), completed_at
from (
  select e.*, gm.series_id,
         pr.rating - coalesce(sum(e.delta) over (partition by e.user_id order by e.completed_at desc, e.id
                                rows between unbounded preceding and 1 preceding), 0) as rating_after
  from (select id, season_id, game_match_id, completed_at, player_one as user_id, player_one_delta as delta from public.ranked_matches where status = 'finished'
        union all
        select id, season_id, game_match_id, completed_at, player_two, player_two_delta from public.ranked_matches where status = 'finished') e
  join public.player_ratings pr using (user_id)
  left join public.game_matches gm on gm.id = e.game_match_id) x;

-- Rank arrows: ladder position now vs p_days ago (rating then = rating now − deltas since). Placed players, top 100.
create or replace function public.leaderboard_movement(p_days integer default 7)
returns table (user_id uuid, position_now integer, position_then integer)
language sql stable security definer set search_path = '' as $$
  with r as (
    select pr.user_id, pr.rating,
           pr.rating - coalesce((select sum(h.delta) from public.rating_history h
                                 where h.user_id = pr.user_id and h.created_at > now() - make_interval(days => least(greatest(p_days, 1), 90))), 0) as rating_then
    from public.player_ratings pr join public.profiles p on p.id = pr.user_id
    where pr.placement_games >= 5 and not p.hidden_from_public)
  select user_id, (rank() over (order by rating desc))::int, (rank() over (order by rating_then desc))::int
  from r order by 2 limit 100 $$;

-- Climbers this week (frame 09 side panel).
create or replace function public.season_climbers(p_limit integer default 5, p_days integer default 7)
returns table (username text, display_name text, avatar_url text, gained integer)
language sql stable security definer set search_path = '' as $$
  select p.username, p.display_name, p.avatar_url, sum(h.delta)::int
  from public.rating_history h join public.profiles p on p.id = h.user_id
  where h.created_at > now() - make_interval(days => least(greatest(p_days, 1), 90)) and not p.hidden_from_public
  group by p.id having sum(h.delta) > 0
  order by 4 desc limit least(greatest(p_limit, 1), 20) $$;
grant execute on function public.leaderboard_movement(integer), public.season_climbers(integer, integer) to anon, authenticated;
```

The results page reads the player's own `rating_history` row for the series (`series_id`) or the classic ranked match (`ranked_match_id`). That gives "1,840 → 1,863 · +23".

**Existing players.** Each of the 12 past matches gets 2 history rows. This is exact unless someone's rating ever hit the 0 floor, which isn't the case today (minimum 984). Nothing else changes.

**Rollback.** `drop function public.season_climbers(integer, integer), public.leaderboard_movement(integer); drop table public.rating_history;` Drop this after section 2's `apply_ranked_result`, which writes to it.

---

## 4. Public results summary → last-10 form

```sql
-- Win/loss/draw + date only. No opponent, room, score or match id. One entry per classic match or Battle series.
create or replace function public.player_recent_results(p_username text, p_limit integer default 10)
returns table (result text, played_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with p as (select id from public.profiles where lower(username) = lower(p_username)),
  games as (
    select case when m.winner_id is null then 'D' when m.winner_id = p.id then 'W' else 'L' end as result, m.completed_at as played_at
    from p join public.match_players mp on mp.user_id = p.id join public.game_matches m on m.id = mp.match_id
    where m.series_id is null and m.status = 'finished' and m.completed_at is not null
    union all
    select case when s.winner_id is null then 'D' when s.winner_id = p.id then 'W' else 'L' end, s.completed_at
    from p join public.battle_series_players sp on sp.user_id = p.id join public.battle_series s on s.id = sp.series_id
    where s.status = 'finished' and s.completed_at is not null)
  select result, played_at from games order by played_at desc limit least(greatest(p_limit, 1), 20) $$;
grant execute on function public.player_recent_results(text, integer) to anon, authenticated;
```

**Existing players.** Nothing changes. This is read-only. Anyone, including guests, can now see a W/L/D strip with dates on a public profile. ❓7 covers hidden accounts.

**Rollback.** `drop function public.player_recent_results(text, integer);`

---

## 5. Battle stats summed per series

```sql
-- Participants only. Replaces the "final round only" numbers on the results card.
create or replace function public.series_stats(p_series uuid)
returns table (user_id uuid, rounds_played integer, rounds_won integer, rounds_filled integer, time_to_fill_ms bigint,
               cells_filled integer, mistakes integer, attacks_sent integer, attacks_blocked integer, energy_earned integer)
language sql stable security definer set search_path = '' as $$
  select sp.user_id, count(m.id)::int, sp.rounds_won, count(mp.completed_at)::int,
         coalesce(sum(extract(epoch from (mp.completed_at - m.started_at)) * 1000) filter (where mp.completed_at is not null), 0)::bigint,
         coalesce(sum(mp.correct_cells), 0)::int, coalesce(sum(mp.mistakes), 0)::int,
         coalesce(sum(bp.skills_cast), 0)::int, coalesce(sum(bp.attacks_blocked), 0)::int, coalesce(sum(bp.energy_generated), 0)::int
  from public.battle_series_players sp
  join public.game_matches m on m.series_id = sp.series_id
  left join public.match_players  mp on mp.match_id = m.id and mp.user_id = sp.user_id
  left join public.battle_players bp on bp.match_id = m.id and bp.user_id = sp.user_id
  where sp.series_id = p_series
    and exists (select 1 from public.battle_series_players me where me.series_id = p_series and me.user_id = (select auth.uid()))
  group by sp.user_id, sp.rounds_won $$;
grant execute on function public.series_stats(uuid) to authenticated;
```

The results card then shows: total time to fill (over the rounds you filled), mistakes, attacks sent, attacks blocked and energy earned across all rounds. Drawn replays count as rounds played. The "BATTLE STATS · FINAL ROUND ONLY" note goes away.

**Existing players.** Read-only. Past series work immediately, because every round's `battle_players` row is already stored.

**Rollback.** `drop function public.series_stats(uuid);` The client falls back to the final-round numbers and the note.

---

## 6. Server-side rematch request expiry

```sql
alter table public.match_players add column rematch_requested_at timestamptz;   -- reaches the client via to_jsonb(mp) in the snapshot

create or replace function private.rematch_expiry() returns trigger
language plpgsql security definer set search_path = '' as $$
declare other public.match_players; other_seen timestamptz;
begin
  if new.rematch = 'requested' then new.rematch_requested_at := now(); end if;       -- asking again restarts the window
  if new.rematch = 'accepted' and old.rematch is distinct from 'accepted' then
    select * into other from public.match_players where match_id = new.match_id and user_id <> new.user_id;
    -- Battle intermissions also use 'accepted' (next_ready). There the other row is never 'requested', so this is skipped.
    if other.rematch = 'requested' then
      select rp.last_seen into other_seen from public.room_players rp join public.game_matches m on m.room_id = rp.room_id
      where m.id = new.match_id and rp.user_id = other.user_id;
      if other.rematch_requested_at is null or other.rematch_requested_at < now() - interval '30 seconds'     -- ❓ window
         or other_seen is null or other_seen < now() - interval '15 seconds' then
        raise exception 'That rematch request expired. Ask for a new one.' using errcode = 'P0001';
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger match_players_rematch_expiry before update of rematch on public.match_players
for each row execute function private.rematch_expiry();
```

The client gets the countdown bar from frames 64/65 by reading `rematch_requested_at`. Expired requests show "Request expired · ask again". `suduel_command` and the start-race edge function are unchanged. The trigger runs inside the existing `rematch_accept` update, and the error reaches the room's error banner.

**Existing players.** The 4 stale `requested` rows have no timestamp, so they can't be accepted any more. Their players can simply ask again. Live accept/decline/request flows are otherwise unchanged.

**Rollback.** `drop trigger match_players_rematch_expiry on public.match_players; drop function private.rematch_expiry(); alter table public.match_players drop column rematch_requested_at;`

---

## 7. Skin catalog

```sql
-- Same ids and slugs, so inventories, equipped skins and the client's slug map keep working.
-- "classic" is already named "Classic Blue". Mint and Carbon are unchanged.
update public.cosmetic_items set name = 'Gold Rush', preview = '{"cell":"#1a1406","accent":"#ffd03b","rarity":"EPIC"}'
where slug = 'solar';
insert into public.cosmetic_items (slug, name, category, description, preview, unlock_requirement) values
  ('void',    'Void',    'board_skin', 'Deep violet grid with a starfield frame.', '{"cell":"#130926","accent":"#b379ff","rarity":"EPIC"}', '{"shop":"coming_soon"}'),
  ('arctic',  'Arctic',  'board_skin', 'Ice-blue grid with a frost frame.',        '{"cell":"#0d2837","accent":"#7fe3ff","rarity":"RARE"}',      '{"shop":"coming_soon"}'),
  ('inferno', 'Inferno', 'board_skin', 'Ember grid with a molten frame.',          '{"cell":"#1f0904","accent":"#ff8a3d","rarity":"LEGENDARY"}',      '{"shop":"coming_soon"}')
on conflict (slug) do nothing;
```

**Existing players.** Nobody loses anything. All 11 owners keep Classic Blue equipped. The new skins aren't granted to anyone; `equip_cosmetic` already refuses items you don't own. The Locker shows them as locked (it already renders Void, Arctic and Inferno from `BOARD_SKINS`).

**Rollback.**
```sql
update public.cosmetic_items set name = 'Solar', preview = '{"cell":"#251f0b","accent":"#ffd03b"}' where slug = 'solar';
delete from public.cosmetic_items c where c.slug in ('void','arctic','inferno')
  and not exists (select 1 from public.player_inventory i where i.item_id = c.id);
```
A new skin that somebody owns is kept; the inventory foreign key protects it.

---

## 8. Shop page (frame 11), "price coming soon" only

No tables, prices, currency or purchase RPC. One optional policy lets guests browse:

```sql
create policy cosmetics_guest_read on public.cosmetic_items for select to anon using (true);
grant select on public.cosmetic_items to anon;
```

Frontend: a `/shop` route and `SHOP_ENABLED = true` (the top-bar link appears). There's a featured drop (Void) and a grid of board skins and titles. Each card shows rarity, "PRICE COMING SOON", a disabled "COMING SOON" button, and "OWNED" on items you have. It has no purchase or currency UI.

**Existing players.** A new page and a top-bar link. Nothing else changes.

**Rollback.** Set `SHOP_ENABLED = false`, then `drop policy cosmetics_guest_read on public.cosmetic_items; revoke select on public.cosmetic_items from anon;`

---

## After approval: frontend work (not in the migration)

1. **Kit and profiles:** tier and division from `player_ranks` (Unranked n/5, Grandmaster emblem, shield indicator). Replace the Diamond I stand-in for Master/Legend.
2. **Ranked page:** frame 90 tiers & season, frame 91 rank up, frame 92 placements.
3. **Leaderboard:** rank arrows (`leaderboard_movement`), climbers panel (`season_climbers`), and the `hidden_from_public` filter (once that column exists).
4. **Results:** rating before → after + delta (`rating_history`), summed series stats (`series_stats`), rematch countdown (`rematch_requested_at`).
5. **Public profile:** last-10 form strip (`player_recent_results`).
6. **Shop page** (frame 11).

Each one gets a commit, Figma vs app side-by-sides at 1440, and the full test suite.
