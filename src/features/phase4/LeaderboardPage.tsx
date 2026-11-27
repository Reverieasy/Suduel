import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/Avatar'
import { Alert } from '../../components/ui/Feedback'
import { Loader } from '../../components/ui/Loader'
import { RankEmblem } from '../../components/ui/RankEmblem'
import { emblemForTier, rankLabel } from '../../components/ui/kit'
import { useAuth } from '../auth/store'
import { loadActiveSeason } from '../profiles/data'
import { loadLeaderboard, loadLeaderboardExtras, loadMyRank, type LeaderboardEntry, type LeaderboardExtras } from './api'
import '../../styles/v3/leaderboard.css'

const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (n: number) => n.toLocaleString('en-US')
const tierLabel = (tier: string) => rankLabel(emblemForTier(tier).tier, null)

function Tier({ tier, size = 30 }: { tier: string; size?: number }) {
  const e = emblemForTier(tier)
  return <span className="lb-tier"><RankEmblem tier={e.tier} division={e.division} size={size} showPlate={false} /><span>{rankLabel(e.tier, null)}</span></span>
}

/**
 * V3 / 09 Leaderboard · Hall of Fame. Shows what the app can compute today:
 * podium, ranked table, win rate, equipped titles, season countdown and your standing.
 * Hidden until data exists: rank movement, last-10 form, biggest climbers, Grandmaster line/cutoff, tabs.
 */
export default function LeaderboardPage() {
  const me = useAuth((s) => s.session?.user.id)
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null)
  const [extras, setExtras] = useState<LeaderboardExtras | null>(null)
  const [season, setSeason] = useState<{ name: string; daysLeft: number } | null>(null)
  const [mine, setMine] = useState<{ rank: number; rating: number; tier: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  useEffect(() => {
    let active = true
    void loadLeaderboard().then((data) => {
      // Only players with at least one ranked series are ranked; everyone starts at 1000.
      const ranked = data.filter((e) => e.profiles?.username && e.ranked_matches > 0)
      if (!active) return
      setEntries(ranked)
      void loadLeaderboardExtras(ranked.map((e) => e.user_id)).then((x) => { if (active) setExtras(x) }).catch(() => undefined)
    }).catch((failure) => { if (active) { setEntries([]); setError(failure instanceof Error ? failure.message : 'Leaderboard unavailable.') } })
    void loadActiveSeason().then((s) => { if (active && s) setSeason({ name: s.name, daysLeft: Math.max(0, Math.ceil((Date.parse(s.ends_at) - Date.now()) / 86_400_000)) }) }).catch(() => undefined)
    if (me) void loadMyRank(me).then((r) => { if (active) setMine(r) }).catch(() => undefined)
    return () => { active = false }
  }, [me])
  if (entries === null) return <Loader label="LOADING LEADERBOARD…" />
  const daysLeft = season?.daysLeft ?? null
  const podium = entries.slice(0, 3)
  const rest = entries.slice(3)
  const shown = showAll ? rest : rest.slice(0, 17)
  const myIndex = me ? entries.findIndex((e) => e.user_id === me) : -1
  const winRate = (id: string) => { const s = extras?.stats.get(id); return s && s.total ? `${Math.round((s.wins / s.total) * 100)}%` : '—' }
  const above = mine && myIndex > 0 ? entries[myIndex - 1] : mine && myIndex === -1 && entries.length ? entries[entries.length - 1] : null

  return <div className="hall">
    <span className="hall-ghost" aria-hidden="true">S01</span>
    <header className="hall-head"><span className="mono-label yellow">{(season?.name ?? 'SEASON 01').toUpperCase()} · LIVE{daysLeft !== null ? ` · ${daysLeft} ${daysLeft === 1 ? 'DAY' : 'DAYS'} LEFT` : ''}</span><h1>HALL OF FAME</h1><nav className="hall-tabs" aria-label="Leaderboard"><span aria-current="page">SEASON</span></nav></header>
    {error && <Alert>{error}</Alert>}
    {!entries.length && !error && <div className="empty-panel"><p>No ranked players yet. Win a ranked series to claim the top spot.</p><Link to="/ranked" className="button">PLAY RANKED</Link></div>}

    {podium.length > 0 && <ol className="podium" aria-label="Top three">{podium.map((e, i) => {
      const p = e.profiles!, s = extras?.stats.get(e.user_id), place = i + 1
      return <li key={e.user_id} className={`podium-${place}`} style={{ order: place === 1 ? 2 : place === 2 ? 1 : 3 }}>
        <Link to={`/players/${encodeURIComponent(p.username)}`} aria-label={`#${place} ${p.username}, ${fmt(e.rating)} rating`}>
          <span className="podium-n" aria-hidden="true">{place}</span>
          {place === 1 && <span className="podium-crown" aria-hidden="true"><i /><i /><i /></span>}
          <RankEmblem tier={emblemForTier(e.rank_tier).tier} division={emblemForTier(e.rank_tier).division} size={place === 1 ? 96 : 80} />
          <span className="podium-name"><Avatar name={p.username} url={p.avatar_url} tone={place === 1 ? 'gold' : place === 2 ? 'blue' : 'red'} size={place === 1 ? 46 : 40} /><b>{p.username.toUpperCase()}</b></span>
          <span className="podium-handle">@{p.username}</span>
          {extras?.titles.get(e.user_id) && <span className="tag tag-muted">{extras.titles.get(e.user_id)!.toUpperCase()}</span>}
          <strong>{fmt(e.rating)}</strong>
          {s && s.total > 0 && <small>{s.wins}–{s.losses} · {winRate(e.user_id)} WIN RATE</small>}
        </Link>
      </li>
    })}</ol>}

    <div className="hall-body">
      {rest.length > 0 && <section className="lb-table" aria-label="Rankings">
        <div className="lb-row lb-head" aria-hidden="true"><span>#</span><span>PLAYER</span><span>TIER</span><span>WIN %</span><span>RATING</span></div>
        <ol>{shown.map((e, i) => {
          const p = e.profiles!, rank = i + 4
          return <li key={e.user_id}><Link className={`lb-row${e.user_id === me ? ' is-me' : ''}`} to={`/players/${encodeURIComponent(p.username)}`}>
            <span className="lb-rank">{pad(rank)}</span>
            <span className="lb-player"><Avatar name={p.username} url={p.avatar_url} tone={rank % 3 === 0 ? 'red' : rank % 3 === 1 ? 'gold' : 'blue'} size={34} /><span><b>{p.username.toUpperCase()}{e.user_id === me ? ' (YOU)' : ''}</b><small>@{p.username}{extras?.titles.get(e.user_id) ? ` · ${extras.titles.get(e.user_id)!.toUpperCase()}` : ''}</small></span></span>
            <Tier tier={e.rank_tier} />
            <span className="lb-win">{winRate(e.user_id)}</span>
            <strong className="lb-rating">{fmt(e.rating)}</strong>
          </Link></li>
        })}</ol>
        {rest.length > shown.length && <button className="button button-outline lb-more" onClick={() => setShowAll(true)}>SHOW ALL {entries.length}</button>}
      </section>}

      {mine && <aside className="standing">
        <RankEmblem tier={emblemForTier(mine.tier).tier} division={emblemForTier(mine.tier).division} size={70} />
        <div><span className="mono-label blue">YOUR STANDING</span><strong>#{mine.rank}</strong><span className="standing-rating">{fmt(mine.rating)} RATING · {tierLabel(mine.tier)}</span></div>
        {above && above.user_id !== me && above.rating > mine.rating && <p>{fmt(above.rating - mine.rating)} rating to {myIndex > 0 ? `#${myIndex}` : `the top ${entries.length}`}</p>}
      </aside>}
    </div>
  </div>
}
