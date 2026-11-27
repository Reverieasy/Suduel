-- PROPOSAL (not applied): name moderation + hide-from-public flag.
-- Review before moving into supabase/migrations.
--
-- Two kinds of blocklist terms, to avoid "Scunthorpe" false positives:
--   contains: unambiguous slurs, blocked anywhere in the name (Hitlerfan, xX_n1gg3r_Xx)
--   exact:    short or ambiguous words, blocked only when they are the whole name (Rape, F4G, KKK_88),
--             so Grapefruit, Scunthorpe, Therapist, Raccoon, Spicy, Fagundes, Nazareth stay allowed.
-- Dry run against sample strings (no user data) on 2026-11-27: all of the above behave as described.

-- Lowercase, drop separators, undo l33t swaps 0→o 1→i 3→e 4→a 5→s 7→t.
create or replace function private.name_normalize(p text) returns text
language sql immutable set search_path = '' as $$
  select translate(lower(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')), '013457', 'oieast')
$$;
-- Collapse repeated characters: "niiigga" -> "niga".
create or replace function private.name_collapse(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(coalesce(p, ''), '(.)\1+', '\1', 'g')
$$;

create table if not exists private.name_blocklist (
  term text primary key check (term = private.name_normalize(term)),
  match text not null check (match in ('contains', 'exact'))
);
insert into private.name_blocklist(term, match)
select t, 'contains' from unnest(array['nigger','nigga','faggot','tranny','wetback','beaner','raghead','towelhead','pedophile','heilhitler','siegheil','hitler']) t
union all
select t, 'exact' from unnest(array['niga','nigr','fag','fagot','dyke','spic','chink','gook','kike','coon','paki','cunt','whore','slut','rape','rapist','retard','nazi','kkk','pedo','molest']) t
on conflict (term) do nothing;
-- Extend later with: insert into private.name_blocklist values (private.name_normalize('...'), 'exact');

create or replace function private.name_blocked(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  with n as (
    select private.name_normalize(p) as norm,
           private.name_collapse(private.name_normalize(p)) as collapsed,
           regexp_replace(lower(coalesce(p, '')), '[^a-z]', '', 'g') as letters,                         -- digits dropped
           regexp_replace(private.name_normalize(p), '[^a-z]', '', 'g') as swapped_letters                -- digits swapped
  )
  select exists (
    select 1 from private.name_blocklist b, n
    where (b.match = 'contains' and (
            n.norm like '%' || b.term || '%'
            or (length(private.name_collapse(b.term)) >= 4 and n.collapsed like '%' || private.name_collapse(b.term) || '%')))
       or (b.match = 'exact' and (
            private.name_collapse(b.term) in (n.collapsed, private.name_collapse(n.letters), private.name_collapse(n.swapped_letters))
            or b.term in (n.letters, n.swapped_letters)))
  )
$$;
revoke all on function private.name_blocked(text) from public;

-- Enforce on profile insert (sign-up) and on any username / display_name change.
-- Existing rows are not re-checked until their name changes.
create or replace function private.enforce_name_policy() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (tg_op = 'INSERT' or new.username is distinct from old.username) and private.name_blocked(new.username) then
    raise exception 'USERNAME_NOT_ALLOWED' using errcode = 'P0001', hint = 'That username isn''t allowed';
  end if;
  -- Recommended: display_name is user-editable and shown publicly (leaderboard, profiles).
  if (tg_op = 'INSERT' or new.display_name is distinct from old.display_name) and private.name_blocked(new.display_name) then
    raise exception 'DISPLAY_NAME_NOT_ALLOWED' using errcode = 'P0001', hint = 'That name isn''t allowed';
  end if;
  return new;
end $$;
drop trigger if exists profiles_name_policy on public.profiles;
create trigger profiles_name_policy
  before insert or update of username, display_name on public.profiles
  for each row execute function private.enforce_name_policy();

-- Register pre-check, so the form can say why inline. (Errors raised inside the auth sign-up trigger
-- reach the client only as a generic "Database error saving new user".)
create or replace function public.suduel_username_status(p_username text) returns text  -- ok | invalid | taken | blocked
language sql stable security definer set search_path = '' as $$
  select case
    when p_username is null or p_username !~ '^[A-Za-z0-9_]{3,20}$' then 'invalid'
    when private.name_blocked(p_username) then 'blocked'
    when exists (select 1 from public.profiles where lower(username) = lower(p_username)) then 'taken'
    else 'ok'
  end
$$;
revoke all on function public.suduel_username_status(text) from public;
grant execute on function public.suduel_username_status(text) to anon, authenticated;

-- Moderator-only flag. Not added to the column UPDATE grants, so players cannot change it.
alter table public.profiles add column if not exists hidden_from_public boolean not null default false;

create or replace function public.public_top_players()
returns table (username text, rating integer)
language sql stable security definer set search_path = '' as $$
  select p.username, r.rating::int as rating
  from public.player_ratings r
  join public.profiles p on p.id = r.user_id
  where r.ranked_matches > 0
    and p.username is not null
    and not p.hidden_from_public
  order by r.rating desc, r.ranked_matches desc, p.username
  limit 10
$$;
