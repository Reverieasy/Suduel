import { requireBackend } from '../../lib/supabase'
import { rankFromHistory, rankFromView, type Rank } from '../ranked/ranks'

export type SeriesStats = { rounds_played: number; rounds_won: number; rounds_filled: number; time_to_fill_ms: number; cells_filled: number; mistakes: number; attacks_sent: number; attacks_blocked: number; energy_earned: number }

/** Battle stats summed across every round of a series (participants only; series_stats RPC). */
export async function loadSeriesStats(seriesId: string): Promise<Map<string, SeriesStats>> {
  const { data, error } = await requireBackend().rpc('series_stats', { p_series: seriesId })
  if (error) throw new Error('Series stats are unavailable.')
  return new Map((data ?? []).map((r) => [r.user_id, r as SeriesStats]))
}

export type RatingChange = { before: number; after: number; delta: number; rank: ReturnType<typeof rankFromHistory>; previous: ReturnType<typeof rankFromHistory> | null; now: Rank | null }

/**
 * Your rating_history row for this ranked series (written when the series closes), the row before it,
 * and your current rank (placements / shield). Null when the series wasn't ranked or isn't recorded yet.
 */
export async function loadRatingChange(userId: string, seriesId: string): Promise<RatingChange | null> {
  const db = requireBackend()
  const { data: row } = await db.from('rating_history').select('rating,delta,tier,division,created_at').eq('user_id', userId).eq('series_id', seriesId).maybeSingle()
  if (!row) return null
  const [{ data: prev }, { data: rank }] = await Promise.all([
    db.from('rating_history').select('rating,tier,division').eq('user_id', userId).lt('created_at', row.created_at).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    db.from('player_ranks').select('rating,tier,division,placement_games,shield_losses,ladder_position').eq('user_id', userId).maybeSingle(),
  ])
  return {
    before: row.rating - row.delta, after: row.rating, delta: row.delta,
    rank: rankFromHistory(row), previous: prev ? rankFromHistory(prev) : null, now: rank ? rankFromView(rank) : null,
  }
}
