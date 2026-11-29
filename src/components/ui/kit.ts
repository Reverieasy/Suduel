// Non-component exports for the V3 Kit (kept separate so component files stay fast-refresh friendly).
import type { Skill } from '../../features/battle/rules'

export type ButtonTone = 'blue' | 'red' | 'gold' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

/** Class names for the V3 Button, so links can share the look: <Link className={buttonClass('gold')}>. */
export function buttonClass(tone: ButtonTone = 'blue', size: ButtonSize = 'md', extra = '') {
  return ['button', tone === 'blue' ? '' : tone === 'ghost' ? 'button-outline' : `button-${tone}`, size === 'md' ? '' : size === 'sm' ? 'button-small' : 'button-large', extra].filter(Boolean).join(' ')
}

export const ATTACK_ICON: Record<Skill, string> = { fog: '/v3/icon-fog.svg', freeze: '/v3/icon-freeze.svg', scramble: '/v3/icon-scramble.svg', shield: '/v3/icon-shield.svg' }
export const BADGE_ICON: Record<Skill, string> = { fog: '/v3/badge-fog.svg', freeze: '/v3/badge-freeze.svg', scramble: '/v3/badge-scramble.svg', shield: '/v3/badge-shield.svg' }

/** Board skins are cosmetic only. Keys are cosmetic_items.slug values ("solar" is shown as Gold Rush). */
export const BOARD_SKINS = {
  classic: { name: 'Classic Blue', rarity: 'DEFAULT' },
  solar: { name: 'Gold Rush', rarity: 'EPIC' },
  void: { name: 'Void', rarity: 'EPIC' },
  arctic: { name: 'Arctic', rarity: 'RARE' },
  mint: { name: 'Mint', rarity: 'RARE' },
  inferno: { name: 'Inferno', rarity: 'LEGENDARY' },
  carbon: { name: 'Carbon', rarity: 'RARE' },
} as const
export type BoardSkinId = keyof typeof BOARD_SKINS
export function isBoardSkin(value: string | null | undefined): value is BoardSkinId {
  return !!value && value in BOARD_SKINS
}

export type RankTier = 'unranked' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'grandmaster'
export type RankDivision = 'III' | 'II' | 'I'
/**
 * Maps a stored rank_tier to an emblem. Until the Phase 4 migration, pre-V3 tiers without
 * their own emblem (Master, Legend) render as Diamond I so no badge is ever blank.
 */
export function emblemForTier(tier: string | null | undefined): { tier: RankTier; division: RankDivision | null } {
  const t = (tier ?? '').toLowerCase()
  if (t === 'master' || t === 'legend') return { tier: 'diamond', division: 'I' }
  if (t === 'grandmaster') return { tier: 'grandmaster', division: null }
  if (t === 'bronze' || t === 'silver' || t === 'gold' || t === 'platinum' || t === 'diamond') return { tier: t, division: null }
  return { tier: 'unranked', division: null }
}

/** Rank label used in text and aria labels, e.g. "DIAMOND II" or "GRANDMASTER". */
export function rankLabel(tier: RankTier, division?: RankDivision | null) {
  return tier === 'unranked' ? 'UNRANKED' : tier === 'grandmaster' || !division ? tier.toUpperCase() : `${tier.toUpperCase()} ${division}`
}
