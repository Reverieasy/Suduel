import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireBackend } from '../../lib/supabase'

// player_ratings is not in the generated Database types yet (same pattern as phase4/api.ts).
const client = () => requireBackend() as unknown as SupabaseClient

export type MyRating = { rating: number; rank_tier: string }

/** Reads the signed-in player's ranked rating and tier from player_ratings (read-only). */
export function useMyRating(userId: string | null | undefined) {
  const [state, setState] = useState<{ userId: string; value: MyRating | null } | null>(null)
  useEffect(() => {
    if (!userId) return
    let active = true
    void Promise.resolve(client().from('player_ratings').select('rating,rank_tier').eq('user_id', userId).maybeSingle())
      .then(({ data }) => { if (active) setState({ userId, value: (data as MyRating | null) ?? null }) })
      .catch(() => { if (active) setState({ userId, value: null }) })
    return () => { active = false }
  }, [userId])
  return userId && state?.userId === userId ? state.value : null
}

/** Tone used to color a tier label. Master and Legend are pre-migration tiers. */
export function tierTone(tier: string | null | undefined) {
  switch ((tier ?? '').toLowerCase()) {
    case 'bronze': return 'tier-bronze'
    case 'silver': return 'tier-silver'
    case 'gold': return 'tier-gold'
    case 'platinum': return 'tier-platinum'
    case 'diamond': return 'tier-diamond'
    case 'master': case 'legend': case 'grandmaster': return 'tier-grandmaster'
    default: return 'tier-unranked'
  }
}
