import { describe, expect, it } from 'vitest'
import { divisionFor, nextGoal, rankFromRow, rankFromView, rankScore, tierForRating } from './ranks'

// Must match public.rank_tier_for / rank_division_for / player_ranks in 20261129064951_phase4_ranked_seasons.sql.
describe('ranks', () => {
  it('maps ratings to tiers at the approved bands', () => {
    expect([0, 799, 800, 1099, 1100, 1399, 1400, 1699, 1700, 2500].map(tierForRating))
      .toEqual(['bronze', 'bronze', 'silver', 'silver', 'gold', 'gold', 'platinum', 'platinum', 'diamond', 'diamond'])
  })

  it('splits divisions III → I, with Bronze III = 0–599 and Diamond I open-ended', () => {
    expect([0, 599, 600, 699, 700, 799].map((r) => divisionFor(r, 'bronze'))).toEqual(['III', 'III', 'II', 'II', 'I', 'I'])
    expect([800, 899, 900, 1000, 1099].map((r) => divisionFor(r, 'silver'))).toEqual(['III', 'III', 'II', 'I', 'I'])
    expect([1700, 1800, 1900, 2400].map((r) => divisionFor(r, 'diamond'))).toEqual(['III', 'II', 'I', 'I'])
    expect(divisionFor(1050, 'gold')).toBe('III') // tier held by the shield below its floor
  })

  it('shows Unranked until 5 placement series', () => {
    expect(rankFromRow({ rating: 1500, rank_tier: 'Platinum', placement_games: 4 }).label).toBe('UNRANKED')
    expect(rankFromRow({ rating: 1500, rank_tier: 'Platinum', placement_games: 5 }).label).toBe('PLATINUM II')
  })

  it('makes Grandmaster only for top 100 AND 2000+; others at 2000+ stay Diamond I', () => {
    expect(rankFromRow({ rating: 2050, rank_tier: 'Diamond', placement_games: 5 }, 40).label).toBe('GRANDMASTER')
    expect(rankFromRow({ rating: 2050, rank_tier: 'Diamond', placement_games: 5 }, 101).label).toBe('DIAMOND I')
    expect(rankFromRow({ rating: 1990, rank_tier: 'Diamond', placement_games: 5 }, 1).label).toBe('DIAMOND I')
  })

  it('reads the player_ranks view shape', () => {
    expect(rankFromView({ rating: 1840, tier: 'Diamond', division: 2, placement_games: 5, shield_losses: 2, ladder_position: 148 }))
      .toMatchObject({ tier: 'diamond', division: 'II', label: 'DIAMOND II', shield: 2, position: 148, placing: false })
    expect(rankFromView({ rating: 1135, tier: 'Unranked', division: null, placement_games: 3, shield_losses: 0, ladder_position: null }))
      .toMatchObject({ tier: 'unranked', placing: true, placements: 3 })
  })

  it('counts points to the next division, then to the Grandmaster line', () => {
    expect(nextGoal(rankFromRow({ rating: 1840, rank_tier: 'Diamond', placement_games: 5 }))).toMatchObject({ points: 60, label: 'DIAMOND I' })
    expect(nextGoal(rankFromRow({ rating: 1090, rank_tier: 'Silver', placement_games: 5 }))).toMatchObject({ points: 10, label: 'GOLD III' })
    expect(nextGoal(rankFromRow({ rating: 1950, rank_tier: 'Diamond', placement_games: 5 }))).toMatchObject({ points: 50, label: 'THE GRANDMASTER LINE' })
  })

  it('orders ranks for promotion checks', () => {
    expect(rankScore({ tier: 'diamond', division: 'II' })).toBeGreaterThan(rankScore({ tier: 'diamond', division: 'III' }))
    expect(rankScore({ tier: 'gold', division: 'III' })).toBeGreaterThan(rankScore({ tier: 'silver', division: 'I' }))
  })
})
