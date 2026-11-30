import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/store'
import { RankEmblem } from '../../components/ui/RankEmblem'
import { rankLabel } from '../../components/ui/kit'
import { Loader } from '../../components/ui/Loader'
import { loadActiveSeason, loadSeasonResults } from '../profiles/data'
import { useMyRating } from './useMyRating'
import { GRANDMASTER_MIN, GRANDMASTER_SLOTS, PLACEMENT_SERIES, TIER_BANDS, divisionFor, nextGoal, tierForRating } from './ranks'
import '../../styles/v3/ranked-tiers.css'

const fmt = (n: number) => n.toLocaleString('en-US')
const RULES: [string, string][] = [
  ['PER SERIES', 'Rating changes after each best-of-3 Battle series, not each round.'],
  ['FORFEIT = LOSS', 'Leaving concedes the series and counts as a full loss.'],
  ['PLACEMENTS', `Play ${PLACEMENT_SERIES} series to get your first rank. Your badge shows "?" until then.`],
  ['DEMOTION SHIELD', 'After ranking up a tier, your next 2 losses won’t drop you out of it.'],
  ['SOFT RESET', 'Each season pulls everyone halfway back toward Gold II (1,200).'],
]

/** V3 / 90 Tiers & season, with 92 Placements on top while you're still placing. */
export default function RankedTiersPage() {
  const userId = useAuth((s) => s.session?.user.id)
  const mine = useMyRating(userId)
  const [season, setSeason] = useState<{ id: string; name: string; daysLeft: number } | null>(null)
  const [results, setResults] = useState<('W' | 'L' | 'D')[] | null>(null)
  useEffect(() => {
    let active = true
    void loadActiveSeason().then((s) => {
      if (!active || !s) return
      setSeason({ id: s.id, name: s.name, daysLeft: Math.max(0, Math.ceil((Date.parse(s.ends_at) - Date.now()) / 86_400_000)) })
      if (userId) void loadSeasonResults(userId, s.id).then((r) => { if (active) setResults(r) }).catch(() => undefined)
    }).catch(() => undefined)
    return () => { active = false }
  }, [userId])
  if (userId && !mine) return <Loader label="LOADING RANKS…" />
  const rank = mine?.rank
  const goal = rank ? nextGoal(rank) : null
  const seasonName = (season?.name ?? 'Season 01').toUpperCase()

  return <div className="tiers-v3">
    {rank?.placing && <section className="placements" aria-labelledby="placements-title">
      <div className="placements-badge"><span className="unranked-badge" aria-hidden="true">?</span><span className="unranked-plate">UNRANKED</span></div>
      <div className="placements-copy">
        <span className="mono-label yellow">{seasonName} · PLACEMENTS</span>
        <h1 id="placements-title">{rank.placements} OF {PLACEMENT_SERIES}<br />SERIES PLAYED.</h1>
        <p>Win your placement series to land a higher starting rank. Your badge unlocks after series {PLACEMENT_SERIES}.</p>
        <ol className="placement-slots" aria-label="Placement results">{Array.from({ length: PLACEMENT_SERIES }, (_, i) => {
          // Placements count this season's results; series credited from before the season show as played.
          const r = results ? results.slice(-rank.placements)[i] : undefined
          return <li key={i} className={i < rank.placements ? `slot-${r ?? 'P'}` : 'slot-open'}>{i < rank.placements ? r ?? '✓' : '?'}</li>
        })}</ol>
        <div className="projected"><span className="mono-label">PROJECTED</span><RankEmblem tier={tierForRating(rank.rating)} division={divisionFor(rank.rating, tierForRating(rank.rating))} size={44} showPlate={false} /><b>{rankLabel(tierForRating(rank.rating), divisionFor(rank.rating, tierForRating(rank.rating)))}</b><small>{fmt(rank.rating)} RATING TODAY</small></div>
        <Link to="/ranked" className="button button-gold">PLAY PLACEMENT {Math.min(PLACEMENT_SERIES, rank.placements + 1)}</Link>
      </div>
    </section>}

    <header className="tiers-head"><span className="mono-label yellow">{seasonName}{season ? ` · ENDS IN ${season.daysLeft} ${season.daysLeft === 1 ? 'DAY' : 'DAYS'}` : ''}</span>
      {rank?.placing ? <h2 className="tiers-title">CLIMB THE GRID.</h2> : <h1 className="tiers-title">CLIMB THE GRID.</h1>}
      <p>Six tiers, three divisions each. Win ranked Battle series to climb. The top {GRANDMASTER_SLOTS} at {fmt(GRANDMASTER_MIN)}+ become Grandmasters.</p></header>

    <ol className="tier-steps" aria-label="Tiers">{TIER_BANDS.map((b, i) => <li key={b.tier} className={`step-${b.tier}${rank && rank.tier === b.tier ? ' is-mine' : ''}`} style={{ ['--step' as string]: i }}>
      <RankEmblem tier={b.tier} division={b.tier === 'grandmaster' ? null : 'I'} size={110} />
      <div className="step-band"><b>{b.max === null ? `${fmt(b.min)}+ · TOP ${GRANDMASTER_SLOTS}` : `${fmt(b.min)}–${fmt(b.max)}`}</b><span>RATING</span></div>
    </li>)}</ol>

    <div className="tiers-body">
      {rank && !rank.placing && <section className={`your-rank rank-${rank.tier}`} aria-label="Your rank">
        <RankEmblem tier={rank.tier} division={rank.division} size={130} />
        <div>
          <span className="mono-label blue">YOUR RANK{rank.position ? ` · #${rank.position}` : ''}</span>
          <h2>{rank.label}</h2>
          {goal && <><span className="div-bar" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} className={i < Math.round(30 * Math.min(1, (rank.rating - goal.from) / Math.max(1, goal.to - goal.from))) ? 'on' : ''} />)}</span>
            <p className="div-line"><b>{fmt(rank.rating)} RATING</b><span>{goal.points > 0 ? `${fmt(goal.points)} TO ${goal.label}` : `AT ${goal.label}`}</span></p></>}
          {rank.shield > 0 && <p className="shield-chip"><i aria-hidden="true" />{rank.shield > 1 && <i aria-hidden="true" />}DEMOTION SHIELD · {rank.shield} {rank.shield === 1 ? 'LOSS' : 'LOSSES'}</p>}
        </div>
      </section>}
      <section className="how-ranked" aria-labelledby="how-ranked-title"><h2 id="how-ranked-title">HOW RANKED WORKS</h2>
        <dl>{RULES.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
    </div>
  </div>
}
