import type { SupabaseClient } from '@supabase/supabase-js'
import { requireBackend } from '../../lib/supabase'
import { rankFromView, type Rank } from '../ranked/ranks'

// Tables added in Phase 4 are not in the generated types yet (same pattern as phase4/api.ts).
const db = () => requireBackend() as unknown as SupabaseClient

export type ProfileRow = { id: string; username: string; display_name: string; avatar_url: string | null; bio: string; created_at: string }
export type StatsRow = { total_matches: number; wins: number; losses: number; draws: number; completed_puzzles: number; total_completion_time: number }
export type RatingRow = { rating: number; rank_tier: string; ranked_matches: number; current_streak: number; best_streak: number }
export type Equipped = { skinSlug: string | null; skinName: string | null; titleName: string | null }
export type Summary = { profile: ProfileRow; stats: StatsRow | null; rating: RatingRow | null; rank: Rank | null; equipped: Equipped; titlesOwned: number | null; attacksSent: number | null }

export type HistoryEntry = {
  id: string; kind: 'classic' | 'battle'; result: 'W' | 'L' | 'D'; completedAt: string; difficulty: string | null
  opponent: { id: string; username: string; avatar_url: string | null } | null
  rounds: [number, number] | null; fillMs: number | null; ranked: boolean; delta: number | null
}

async function loadEquipped(userId: string): Promise<Equipped> {
  const { data } = await db().from('player_equipped_cosmetics').select('board_skin_id,title_id').eq('user_id', userId).maybeSingle()
  const ids = [data?.board_skin_id, data?.title_id].filter(Boolean) as string[]
  const items = ids.length ? (await db().from('cosmetic_items').select('id,slug,name').in('id', ids)).data ?? [] : []
  const find = (id?: string | null) => items.find((i: { id: string }) => i.id === id) as { slug: string; name: string } | undefined
  return { skinSlug: find(data?.board_skin_id)?.slug ?? null, skinName: find(data?.board_skin_id)?.name ?? null, titleName: find(data?.title_id)?.name ?? null }
}

/** Everything the license card and stats grid need. `self` unlocks owner-only reads (inventory, battle stats). */
export async function loadSummary(profile: ProfileRow, self: boolean): Promise<Summary> {
  const client = db()
  const [stats, rating, rank, equipped, owned, attacks] = await Promise.all([
    client.from('player_stats').select('total_matches,wins,losses,draws,completed_puzzles,total_completion_time').eq('user_id', profile.id).maybeSingle(),
    client.from('player_ratings').select('rating,rank_tier,ranked_matches,current_streak,best_streak').eq('user_id', profile.id).maybeSingle(),
    client.from('player_ranks').select('rating,tier,division,placement_games,shield_losses,ladder_position').eq('user_id', profile.id).maybeSingle(),
    loadEquipped(profile.id),
    self ? client.from('player_inventory').select('item_id,cosmetic_items!inner(category)').eq('user_id', profile.id).eq('cosmetic_items.category', 'title') : Promise.resolve(null),
    self ? client.from('battle_players').select('skills_cast').eq('user_id', profile.id).limit(1000) : Promise.resolve(null),
  ])
  return {
    profile, stats: (stats.data as StatsRow | null) ?? null, rating: (rating.data as RatingRow | null) ?? null, rank: rank.data ? rankFromView(rank.data as Parameters<typeof rankFromView>[0]) : null, equipped,
    titlesOwned: owned && !owned.error ? owned.data.length : null,
    attacksSent: attacks && !attacks.error ? (attacks.data as { skills_cast: number }[]).reduce((n, r) => n + r.skills_cast, 0) : null,
  }
}

export async function loadProfileById(id: string) {
  const { data, error } = await db().from('profiles').select('id,username,display_name,avatar_url,bio,created_at').eq('id', id).maybeSingle()
  if (error) throw new Error('Profile could not load.')
  return data as ProfileRow | null
}
export async function loadProfileByUsername(username: string) {
  const { data, error } = await db().from('profiles').select('id,username,display_name,avatar_url,bio,created_at').eq('username', username).maybeSingle()
  if (error) throw new Error('Could not load this player.')
  return data as ProfileRow | null
}

export async function loadActiveSeason() {
  const { data } = await db().from('competitive_seasons').select('id,name,ends_at').eq('status', 'active').maybeSingle()
  return data as { id: string; name: string; ends_at: string } | null
}

/** Your ranked results this season, oldest first (rating_history deltas: + win, − loss, 0 draw). */
export async function loadSeasonResults(userId: string, seasonId: string) {
  const { data } = await db().from('rating_history').select('delta,created_at').eq('user_id', userId).eq('season_id', seasonId).order('created_at', { ascending: true })
  return ((data ?? []) as { delta: number }[]).map((r) => r.delta > 0 ? 'W' as const : r.delta < 0 ? 'L' as const : 'D' as const)
}

type MatchRow = { id: string; mode: string; difficulty: string; started_at: string; ends_at: string; completed_at: string | null; winner_id: string | null; series_id: string | null; room_id: string }

/**
 * Finished matches for `userId`, newest first. Battle rounds are grouped into one series entry.
 * `withUser` restricts to matches both players took part in (head-to-head on a public profile).
 */
export async function loadHistory(userId: string, limit = 30, withUser?: string): Promise<HistoryEntry[]> {
  const client = db()
  const mine = await client.from('match_players').select('match_id,completed_at').eq('user_id', userId).limit(1000)
  if (mine.error) throw new Error('Your match history could not be loaded. Please refresh to try again.')
  let ids = (mine.data as { match_id: string }[]).map((r) => r.match_id)
  if (withUser && ids.length) ids = ((await client.from('match_players').select('match_id').eq('user_id', withUser).in('match_id', ids)).data ?? []).map((r: { match_id: string }) => r.match_id)
  if (!ids.length) return []
  const matches = await client.from('game_matches').select('id,mode,difficulty,started_at,ends_at,completed_at,winner_id,series_id,room_id').in('id', ids).eq('status', 'finished').order('completed_at', { ascending: false }).limit(Math.max(limit * 3, 60))
  if (matches.error) throw new Error('Your match history could not be loaded. Please refresh to try again.')
  const rows = matches.data as MatchRow[]
  const matchIds = rows.map((m) => m.id)
  const seriesIds = [...new Set(rows.flatMap((m) => m.series_id ? [m.series_id] : []))]
  const [players, series, scores, ranked] = await Promise.all([
    client.from('match_players').select('match_id,user_id,completed_at').in('match_id', matchIds),
    seriesIds.length ? client.from('battle_series').select('id,winner_id,completed_at,status').in('id', seriesIds).eq('status', 'finished') : Promise.resolve({ data: [] }),
    seriesIds.length ? client.from('battle_series_players').select('series_id,user_id,rounds_won').in('series_id', seriesIds) : Promise.resolve({ data: [] }),
    client.from('ranked_matches').select('game_match_id,player_one,player_one_delta,player_two_delta').in('game_match_id', matchIds),
  ])
  const playerRows = (players.data ?? []) as { match_id: string; user_id: string; completed_at: string | null }[]
  const opponentIds = [...new Set(playerRows.filter((p) => p.user_id !== userId).map((p) => p.user_id))]
  const profiles = opponentIds.length ? ((await client.from('profiles').select('id,username,avatar_url').in('id', opponentIds)).data ?? []) as { id: string; username: string; avatar_url: string | null }[] : []
  const opponentOf = (matchId: string) => { const p = playerRows.find((r) => r.match_id === matchId && r.user_id !== userId); return p ? profiles.find((x) => x.id === p.user_id) ?? null : null }
  const deltaOf = (matchId: string) => { const r = ((ranked.data ?? []) as { game_match_id: string; player_one: string; player_one_delta: number; player_two_delta: number }[]).find((x) => x.game_match_id === matchId); return r ? (r.player_one === userId ? r.player_one_delta : r.player_two_delta) : null }
  const result = (winner: string | null): HistoryEntry['result'] => !winner ? 'D' : winner === userId ? 'W' : 'L'

  const entries: HistoryEntry[] = []
  for (const m of rows.filter((r) => r.mode === 'classic')) {
    const own = playerRows.find((p) => p.match_id === m.id && p.user_id === userId)
    const delta = deltaOf(m.id)
    entries.push({ id: m.id, kind: 'classic', result: result(m.winner_id), completedAt: m.completed_at!, difficulty: m.difficulty, opponent: opponentOf(m.id), rounds: null, fillMs: own?.completed_at ? Date.parse(own.completed_at) - Date.parse(m.started_at) : null, ranked: delta !== null, delta })
  }
  for (const s of (series.data ?? []) as { id: string; winner_id: string | null; completed_at: string }[]) {
    const rounds = rows.filter((m) => m.series_id === s.id)
    const score = (scores.data ?? []) as { series_id: string; user_id: string; rounds_won: number }[]
    const mineWon = score.find((x) => x.series_id === s.id && x.user_id === userId)?.rounds_won ?? 0
    const theirsWon = score.find((x) => x.series_id === s.id && x.user_id !== userId)?.rounds_won ?? 0
    const deltas = rounds.map((m) => deltaOf(m.id)).filter((d): d is number => d !== null)
    entries.push({ id: s.id, kind: 'battle', result: result(s.winner_id), completedAt: s.completed_at, difficulty: rounds[0]?.difficulty ?? null, opponent: rounds[0] ? opponentOf(rounds[0].id) : null, rounds: [mineWon, theirsWon], fillMs: null, ranked: deltas.length > 0, delta: deltas.length ? deltas.reduce((a, b) => a + b, 0) : null })
  }
  return entries.sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)).slice(0, limit)
}
