import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/store'
import { Avatar } from '../../components/Avatar'
import { Alert } from '../../components/ui/Feedback'
import { Loader } from '../../components/ui/Loader'
import { formatTime } from '../sudoku/game'
import { loadHistory, loadSummary, type HistoryEntry, type ProfileRow, type Summary } from './data'
import '../../styles/v3/profile.css'

const DAY = 86_400_000
const when = (iso: string) => {
  const d = new Date(iso), now = new Date(), days = Math.floor((new Date(now.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / DAY)
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return days === 0 ? `TODAY ${time}` : days === 1 ? 'YESTERDAY' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()
}

/** V3 / 21 Match history at /profile/history. */
export default function MatchHistoryPage() {
  const { session, profile } = useAuth()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [history, setHistory] = useState<HistoryEntry[] | null>(null)
  const [loadedAt, setLoadedAt] = useState(0)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!session || !profile) return
    let active = true
    const row: ProfileRow = { id: profile.id, username: profile.username, display_name: profile.display_name, avatar_url: profile.avatar_url, bio: '', created_at: profile.created_at }
    void loadSummary(row, false).then((s) => { if (active) setSummary(s) }).catch(() => undefined)
    void loadHistory(profile.id, 100).then((h) => { if (active) { setLoadedAt(Date.now()); setHistory(h) } }).catch((e) => { if (active) { setHistory([]); setError(e instanceof Error ? e.message : 'Match history could not load.') } })
    return () => { active = false }
  }, [session, profile])
  if (history === null) return <Loader label="LOADING HISTORY…" />
  const recent = history.filter((h) => loadedAt - Date.parse(h.completedAt) < 30 * DAY)
  const recentWins = recent.filter((h) => h.result === 'W').length
  const ratingDelta = recent.reduce((n, h) => n + (h.delta ?? 0), 0)
  const hasRanked = recent.some((h) => h.delta !== null)
  return <div className="history-v3">
    <header className="history-head">
      <div><span className="mono-label yellow">YOUR RECORD</span><h1>MATCH HISTORY</h1></div>
      <dl className="history-summary">
        <div><dd className="tone-green">{summary?.stats?.wins ?? '—'}</dd><dt>WINS</dt></div>
        <div><dd className="tone-red">{summary?.stats?.losses ?? '—'}</dd><dt>LOSSES</dt></div>
        <div><dd>{recent.length ? `${Math.round((recentWins / recent.length) * 100)}%` : '—'}</dd><dt>LAST 30 DAYS</dt></div>
        {hasRanked && <div><dd className="tone-blue">{ratingDelta >= 0 ? '+' : '−'}{Math.abs(ratingDelta)}</dd><dt>RATING · 30D</dt></div>}
      </dl>
    </header>
    {error && <Alert>{error}</Alert>}
    {history.length ? <ol className="history-list">{history.map((h) => <li key={h.id} className={`res-${h.result}`}>
      <span className="res-block" role="img" aria-label={h.result === 'W' ? 'Win' : h.result === 'L' ? 'Loss' : 'Draw'}>{h.result}</span>
      {h.opponent ? <Avatar name={h.opponent.username} url={h.opponent.avatar_url} tone="red" size={40} /> : <span className="avatar-gap" />}
      <div className="history-who">{h.opponent ? <Link to={`/players/${encodeURIComponent(h.opponent.username)}`}>vs {h.opponent.username.toUpperCase()}</Link> : <strong>vs RIVAL</strong>}<small>{when(h.completedAt)}</small></div>
      <div><span>MODE</span><strong>{h.ranked ? 'RANKED' : h.kind === 'battle' ? 'BATTLE' : 'CLASSIC RACE'}</strong></div>
      <div><span>PUZZLE</span><strong>{h.difficulty ? h.difficulty.toUpperCase() : '—'} · 9×9</strong></div>
      <div><span>ROUNDS</span><strong>{h.rounds ? `${h.rounds[0]}–${h.rounds[1]}` : '1'}</strong></div>
      <div><span>FILL TIME</span><strong>{h.fillMs !== null ? formatTime(h.fillMs) : '—'}</strong></div>
      <b className={`delta ${h.delta === null ? '' : h.delta >= 0 ? 'up' : 'down'}`}>{h.delta === null ? '—' : `${h.delta >= 0 ? '+' : '−'}${Math.abs(h.delta)}`}</b>
    </li>)}</ol> : <div className="empty-panel"><p>No completed matches yet.</p><Link to="/play" className="button">PLAY NOW</Link></div>}
    <Link to="/profile" className="view-all back">← BACK TO PROFILE</Link>
  </div>
}
