import { useEffect, useState } from 'react'
import { requireBackend } from '../../lib/supabase'

import { rankFromView, type Rank } from './ranks'

export type MyRating = { rating: number; rank: Rank }

/** The signed-in player's rating and rank from the player_ranks view (Unranked during placements, Grandmaster at top 100 + 2000). */
export function useMyRating(userId: string | null | undefined) {
  const [state, setState] = useState<{ userId: string; value: MyRating | null } | null>(null)
  useEffect(() => {
    if (!userId) return
    let active = true
    void Promise.resolve(requireBackend().from('player_ranks').select('rating,tier,division,placement_games,shield_losses,ladder_position').eq('user_id', userId).maybeSingle())
      .then(({ data }) => { if (active) setState({ userId, value: data ? { rating: data.rating ?? 0, rank: rankFromView(data) } : null }) })
      .catch(() => { if (active) setState({ userId, value: null }) })
    return () => { active = false }
  }, [userId])
  return userId && state?.userId === userId ? state.value : null
}

/** Tone used to color a tier label. */
export function tierTone(tier: string | null | undefined) {
  switch ((tier ?? '').toLowerCase()) {
    case 'bronze': return 'tier-bronze'
    case 'silver': return 'tier-silver'
    case 'gold': return 'tier-gold'
    case 'platinum': return 'tier-platinum'
    case 'diamond': return 'tier-diamond'
    case 'grandmaster': return 'tier-grandmaster'
    default: return 'tier-unranked'
  }
}
