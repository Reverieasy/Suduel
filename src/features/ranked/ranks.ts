import type { RankDivision, RankTier } from '../../components/ui/kit'
import { rankLabel } from '../../components/ui/kit'

/** Mirrors the Phase 4 SQL (public.rank_tier_for / rank_division_for / player_ranks). Keep both in sync. */
export const PLACEMENT_SERIES = 5
export const GRANDMASTER_MIN = 2000
export const GRANDMASTER_SLOTS = 100
export const TIER_BANDS: { tier: Exclude<RankTier, 'unranked'>; min: number; max: number | null }[] = [
  { tier: 'bronze', min: 0, max: 799 }, { tier: 'silver', min: 800, max: 1099 }, { tier: 'gold', min: 1100, max: 1399 },
  { tier: 'platinum', min: 1400, max: 1699 }, { tier: 'diamond', min: 1700, max: 1999 }, { tier: 'grandmaster', min: GRANDMASTER_MIN, max: null },
]
// Division boundaries: Bronze III 0–599 / II 600–699 / I 700–799, every other tier 3 × 100 (Diamond I is 1900+).
const DIVISION_STARTS: [RankTier, RankDivision, number][] = [
  ['bronze', 'III', 0], ['bronze', 'II', 600], ['bronze', 'I', 700],
  ['silver', 'III', 800], ['silver', 'II', 900], ['silver', 'I', 1000],
  ['gold', 'III', 1100], ['gold', 'II', 1200], ['gold', 'I', 1300],
  ['platinum', 'III', 1400], ['platinum', 'II', 1500], ['platinum', 'I', 1600],
  ['diamond', 'III', 1700], ['diamond', 'II', 1800], ['diamond', 'I', 1900],
]
const ROMAN: Record<number, RankDivision> = { 1: 'I', 2: 'II', 3: 'III' }
const ORDER: RankTier[] = ['unranked', 'bronze', 'silver', 'gold', 'platinum', 'diamond', 'grandmaster']

export type Rank = { tier: RankTier; division: RankDivision | null; label: string; rating: number; placing: boolean; placements: number; shield: number; position: number | null }

export function tierForRating(rating: number): Exclude<RankTier, 'unranked' | 'grandmaster'> {
  return rating >= 1700 ? 'diamond' : rating >= 1400 ? 'platinum' : rating >= 1100 ? 'gold' : rating >= 800 ? 'silver' : 'bronze'
}
/** Division inside a tier. A tier held by the demotion shield below its floor shows as III. */
export function divisionFor(rating: number, tier: RankTier): RankDivision {
  const starts = DIVISION_STARTS.filter(([t]) => t === tier)
  return [...starts].reverse().find(([, , min]) => rating >= min)?.[1] ?? 'III'
}
const asTier = (t: string | null | undefined): RankTier => {
  const v = (t ?? '').toLowerCase()
  return (ORDER as string[]).includes(v) ? v as RankTier : 'unranked'
}

/** From the player_ranks view (tier: Unranked | Bronze…Diamond | Grandmaster, division 1–3). */
export function rankFromView(v: { rating: number | null; tier: string | null; division: number | null; placement_games: number | null; shield_losses: number | null; ladder_position: number | null }): Rank {
  const tier = asTier(v.tier), division = v.division ? ROMAN[v.division] ?? null : null
  return { tier, division, label: rankLabel(tier, division), rating: v.rating ?? 0, placing: tier === 'unranked', placements: v.placement_games ?? 0, shield: v.shield_losses ?? 0, position: v.ladder_position }
}

/** From a player_ratings row plus (optionally) its ladder position, same rules as the view. */
export function rankFromRow(row: { rating: number; rank_tier: string; placement_games?: number | null; shield_losses?: number | null }, position?: number | null): Rank {
  const placements = row.placement_games ?? 0
  if (placements < PLACEMENT_SERIES) return { tier: 'unranked', division: null, label: 'UNRANKED', rating: row.rating, placing: true, placements, shield: 0, position: null }
  if (position != null && position <= GRANDMASTER_SLOTS && row.rating >= GRANDMASTER_MIN)
    return { tier: 'grandmaster', division: null, label: 'GRANDMASTER', rating: row.rating, placing: false, placements, shield: row.shield_losses ?? 0, position }
  const tier = asTier(row.rank_tier), division = divisionFor(row.rating, tier)
  return { tier, division, label: rankLabel(tier, division), rating: row.rating, placing: false, placements, shield: row.shield_losses ?? 0, position: position ?? null }
}

/** Rank recorded on a rating_history row (tier text + division 1–3). */
export function rankFromHistory(h: { tier: string; division: number | null; rating: number }): { tier: RankTier; division: RankDivision | null; label: string } {
  const tier = asTier(h.tier), division = h.division ? ROMAN[h.division] ?? null : null
  return { tier, division, label: rankLabel(tier, division) }
}

/** Higher is better: tier first, then division (I beats III). */
export function rankScore(r: { tier: RankTier; division: RankDivision | null }) {
  return ORDER.indexOf(r.tier) * 10 + (r.division === 'I' ? 3 : r.division === 'II' ? 2 : r.division === 'III' ? 1 : 0)
}

/** Points to the next division (or to the Grandmaster line from Diamond I). Null at Grandmaster. */
export function nextGoal(rank: Rank): { points: number; label: string; from: number; to: number } | null {
  if (rank.tier === 'grandmaster' || rank.tier === 'unranked') return null
  const next = DIVISION_STARTS.find(([, , min]) => min > rank.rating)
  if (!next) return { points: Math.max(0, GRANDMASTER_MIN - rank.rating), label: 'THE GRANDMASTER LINE', from: 1900, to: GRANDMASTER_MIN }
  const current = [...DIVISION_STARTS].reverse().find(([, , min]) => min <= rank.rating)
  return { points: next[2] - rank.rating, label: rankLabel(next[0], next[1]), from: current?.[2] ?? 0, to: next[2] }
}
