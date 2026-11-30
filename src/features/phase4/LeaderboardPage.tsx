import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/Avatar'
import { Alert } from '../../components/ui/Feedback'
import { Loader } from '../../components/ui/Loader'
import { RankEmblem } from '../../components/ui/RankEmblem'
import { useAuth } from '../auth/store'
import { loadActiveSeason } from '../profiles/data'
import { GRANDMASTER_MIN, GRANDMASTER_SLOTS, nextGoal, rankFromRow, type Rank } from '../ranked/ranks'
import { loadLeaderboard, loadLeaderboardExtras, loadMovement, loadMyRank, loadRecentResults, type FormResult, type LeaderboardEntry, type LeaderboardExtras } from './api'
import '../../styles/v3/leaderboard.css'

const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (n: number) => n.toLocaleString('en-US')
type Move = Map<string, { now: number; then: number }>

function Tier({ rank, size = 30 }: { rank: Rank; size?: number }) {
  return <span className="lb-tier"><RankEmblem tier={rank.tier} division={rank.division} size={size} showPlate={false} /><span>{rank.tier === 'grandmaster' ? 'GM' : rank.label.replace('DIAMOND', 'DIAM')}</span></span>
}
/** ▲ n / ▼ n / – from position then → now. Players new to the ladder show NEW. */
function Movement({ move }: { move?: { now: number; then: number } }) {
  if (!move) return <span className="lb-move" aria-hidden="true">–</span>
  const d = move.then - move.now
  return d > 0 ? <span className="lb-move up" role="img" aria-label={`Up ${d}`}>▲{d}</span> : d < 0 ? <span className="lb-move down" role="img" aria-label={`Down ${-d}`}>▼{-d}</span> : <span className="lb-move" role="img" aria-label="No change">–</span>
}
function Form({ results }: { results?: FormResult[] }) {
  if (!results) return <span className="lb-form" aria-hidden="true" />
  return <span className="lb-form" role="img" aria-label={`Last ${results.length}: ${results.join(' ')}`}>{Array.from({ length: 10 }, (_, i) => <i key={i} className={results[i] ? `f-${results[i]}` : ''} />)}</span>
}

/** V3 / 09 Hall of Fame: podium, ladder with movement and last-10 form, Grandmaster line, your standing, climbers. */
export default function LeaderboardPage() {
  const me = useAuth((s) => s.session?.user.id)
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null)
  const [extras, setExtras] = useState<LeaderboardExtras | null>(null)
  const [season, setSeason] = useState<{ name: string; daysLeft: number } | null>(null)
  const [mine, setMine] = useState<{ rank: number; value: Rank } | null>(null)
  const [week, setWeek] = useState<Move>(new Map()), [day, setDay] = useState<Move>(new Map())
  const [forms, setForms] = useState<Map<string, FormResult[]>>(new Map())
  const [error, setError] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  useEffect(() => {
    let active = true
    void loadLeaderboard().then((data) => {
      const ranked = data.filter((e) => e.profiles?.username)
      if (!active) return
      setEntries(ranked)
      void loadLeaderboardExtras(ranked.map((e) => e.user_id)).then((x) => { if (active) setExtras(x) }).catch(() => undefined)
    }).catch((failure) => { if (active) { setEntries([]); setError(failure instanceof Error ? failure.message : 'Leaderboard unavailable.') } })
    void loadActiveSeason().then((s) => { if (active && s) setSeason({ name: s.name, daysLeft: Math.max(0, Math.ceil((Date.parse(s.ends_at) - Date.now()) / 86_400_000)) }) }).catch(() => undefined)
    void loadMovement(7).then((m) => { if (active) setWeek(m) }).catch(() => undefined)
    void loadMovement(1).then((m) => { if (active) setDay(m) }).catch(() => undefined)
    if (me) void loadMyRank(me).then((r) => { if (active && r) setMine({ rank: r.rank, value: rankFromRow(r.row, r.rank) }) }).catch(() => undefined)
    return () => { active = false }
  }, [me])

  const ranks = useMemo(() => new Map((entries ?? []).map((e, i) => [e.user_id, rankFromRow(e, i + 1)])), [entries])
  const shownIds = useMemo(() => (entries ?? []).slice(0, showAll ? 100 : 20).map((e) => e.profiles!.username), [entries, showAll])
  // Last-10 form only for rows on screen (one public RPC each).
  useEffect(() => {
    let active = true
    const missing = shownIds.filter((u) => !forms.has(u))
    if (!missing.length) return
    void Promise.all(missing.map((u) => loadRecentResults(u).then((r) => [u, r.map((x) => x.result)] as const).catch(() => [u, [] as FormResult[]] as const)))
      .then((pairs) => { if (active) setForms((old) => new Map([...old, ...pairs])) })
    return () => { active = false }
  }, [shownIds, forms])

  if (entries === null) return <Loader label="LOADING LEADERBOARD…" />
  const daysLeft = season?.daysLeft ?? null
  const podium = entries.slice(0, 3)
  const rest = entries.slice(3)
  const shown = showAll ? rest : rest.slice(0, 17)
  const winRate = (id: string) => { const s = extras?.stats.get(id); return s && s.total ? `${Math.round((s.wins / s.total) * 100)}%` : '—' }
  const gmCount = entries.filter((e) => ranks.get(e.user_id)?.tier === 'grandmaster').length
  const cutoff = gmCount === GRANDMASTER_SLOTS ? entries[GRANDMASTER_SLOTS - 1].rating : GRANDMASTER_MIN
  const climbers = [...day.entries()].filter(([id]) => ranks.has(id)).map(([id, m]) => ({ id, gain: m.then - m.now, now: m.now })).filter((c) => c.gain > 0).sort((a, b) => b.gain - a.gain).slice(0, 3)
  const nameOf = (id: string) => entries.find((e) => e.user_id === id)?.profiles?.username
  const myWeek = me ? week.get(me) : undefined
  const goal = mine ? nextGoal(mine.value) : null
  const toLine = mine && mine.value.tier !== 'grandmaster' ? Math.max(0, cutoff - mine.value.rating) : null

  return <div className="hall">
    <span className="hall-ghost" aria-hidden="true">S01</span>
    <header className="hall-head"><span className="mono-label yellow">{(season?.name ?? 'SEASON 01').toUpperCase()} · LIVE{daysLeft !== null ? ` · ${daysLeft} ${daysLeft === 1 ? 'DAY' : 'DAYS'} LEFT` : ''}</span><h1>HALL OF FAME</h1><nav className="hall-tabs" aria-label="Leaderboard"><span aria-current="page">SEASON</span></nav></header>
    {error && <Alert>{error}</Alert>}
    {!entries.length && !error && <div className="empty-panel"><p>No placed players yet. Finish 5 placement series to join the ladder.</p><Link to="/ranked" className="button">PLAY RANKED</Link></div>}

    {podium.length > 0 && <ol className="podium" aria-label="Top three">{podium.map((e, i) => {
      const p = e.profiles!, s = extras?.stats.get(e.user_id), place = i + 1, rank = ranks.get(e.user_id)!
      return <li key={e.user_id} className={`podium-${place}`} style={{ order: place === 1 ? 2 : place === 2 ? 1 : 3 }}>
        <Link to={`/players/${encodeURIComponent(p.username)}`} aria-label={`#${place} ${p.username}, ${fmt(e.rating)} rating, ${rank.label}`}>
          <span className="podium-n" aria-hidden="true">{place}</span>
          {place === 1 && <span className="podium-crown" aria-hidden="true"><i /><i /><i /></span>}
          <RankEmblem tier={rank.tier} division={rank.division} size={place === 1 ? 96 : 80} />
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
        <div className="lb-row lb-head" aria-hidden="true"><span>#</span><span /><span>PLAYER</span><span>TIER</span><span>LAST 10</span><span>WIN %</span><span>RATING</span></div>
        <ol>{shown.map((e, i) => {
          const p = e.profiles!, place = i + 4, rank = ranks.get(e.user_id)!
          const gmLine = gmCount > 0 && gmCount < entries.length && place === gmCount + 1
          return <li key={e.user_id}>{gmLine && <div className="gm-line" role="separator"><span>GRANDMASTER LINE · {fmt(cutoff)}</span></div>}<Link className={`lb-row${e.user_id === me ? ' is-me' : ''}`} to={`/players/${encodeURIComponent(p.username)}`}>
            <span className="lb-rank">{pad(place)}</span>
            <Movement move={week.get(e.user_id)} />
            <span className="lb-player"><Avatar name={p.username} url={p.avatar_url} tone={place % 3 === 0 ? 'red' : place % 3 === 1 ? 'gold' : 'blue'} size={34} /><span><b>{p.username.toUpperCase()}{e.user_id === me ? ' (YOU)' : ''}</b><small>@{p.username}{extras?.titles.get(e.user_id) ? ` · ${extras.titles.get(e.user_id)!.toUpperCase()}` : ''}</small></span></span>
            <Tier rank={rank} />
            <Form results={forms.get(p.username)} />
            <span className="lb-win">{winRate(e.user_id)}</span>
            <strong className="lb-rating">{fmt(e.rating)}</strong>
          </Link></li>
        })}</ol>
        {rest.length > shown.length && <button className="button button-outline lb-more" onClick={() => setShowAll(true)}>SHOW ALL {entries.length}</button>}
      </section>}

      <aside className="hall-side">
        {mine && <section className="standing">
          <RankEmblem tier={mine.value.tier} division={mine.value.division} size={70} />
          <div><span className="mono-label blue">YOUR STANDING</span><strong>#{mine.rank}</strong>
            {myWeek && myWeek.then !== myWeek.now ? <span className={`standing-move ${myWeek.then > myWeek.now ? 'up' : 'down'}`}>{myWeek.then > myWeek.now ? '▲' : '▼'} {Math.abs(myWeek.then - myWeek.now)} this week</span>
              : <span className="standing-rating">{fmt(mine.value.rating)} RATING · {mine.value.label}</span>}</div>
          {toLine !== null && toLine > 0 ? <p>{fmt(toLine)} rating to the Grandmaster line</p> : goal && goal.points > 0 ? <p>{fmt(goal.points)} rating to {goal.label}</p> : null}
          {toLine !== null && <span className="standing-bar" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} className={i < Math.round(24 * Math.min(1, mine.value.rating / cutoff)) ? 'on' : ''} />)}</span>}
        </section>}
        {!mine && me && <section className="standing standing-placing"><div><span className="mono-label blue">YOUR STANDING</span><p>Finish your 5 placement series to join the ladder.</p><Link to="/ranked/tiers" className="text-link">SEE YOUR PLACEMENTS</Link></div></section>}
        {climbers.length > 0 && <section className="climbers"><h2>BIGGEST CLIMBERS · 24H</h2><ol>{climbers.map((c) => <li key={c.id}><span className="lb-move up" aria-hidden="true">▲</span><b>{(nameOf(c.id) ?? '').toUpperCase()}</b><span className="climb-gain">+{c.gain}</span><span className="climb-pos">#{pad(c.now)}</span></li>)}</ol></section>}
        <section className="gm-cutoff"><span className="mono-label red">GRANDMASTER CUTOFF</span><strong>{fmt(cutoff)}{gmCount < GRANDMASTER_SLOTS ? '+' : ''}</strong><p>{gmCount < GRANDMASTER_SLOTS ? `Top ${GRANDMASTER_SLOTS} at ${fmt(GRANDMASTER_MIN)}+ rating become Grandmasters. ${GRANDMASTER_SLOTS - gmCount} spots open.` : `Rating of #${GRANDMASTER_SLOTS}. Climb past it to take a spot.`}</p></section>
      </aside>
    </div>
  </div>
}
