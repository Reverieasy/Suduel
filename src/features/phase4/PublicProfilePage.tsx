import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/store'
import { Alert } from '../../components/ui/Feedback'
import { Loader } from '../../components/ui/Loader'
import { loadHistory, loadProfileByUsername, loadSummary, type HistoryEntry, type Summary } from '../profiles/data'
import { MatchRows, PlayerLicense, StatsGrid } from '../profiles/License'
import { statCells } from '../profiles/stats'
import { loadRecentResults, type FormResult } from './api'

const ago = (iso: string) => {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000)
  return mins < 60 ? `${Math.max(1, mins)} min ago` : mins < 1440 ? `${Math.round(mins / 60)} hours ago` : `${Math.round(mins / 1440)} days ago`
}

/** V3 / 44 Public player profile. Another player's full match list is private; head-to-head uses shared matches. */
export default function PublicProfilePage() {
  const { username } = useParams()
  const me = useAuth((s) => s.session?.user.id)
  const [state, setState] = useState<{ username: string; summary: Summary | null; h2h: HistoryEntry[]; error: string | null } | null>(null)
  const current = state?.username === username ? state : null
  const [form, setForm] = useState<{ username: string; results: { result: FormResult; played_at: string }[] } | null>(null)
  // Public last-10 (W/L/D + date only). Hidden accounts keep theirs on the profile, by design.
  useEffect(() => {
    if (!username) return
    let active = true
    void loadRecentResults(username, 10).then((results) => { if (active) setForm({ username, results }) }).catch(() => undefined)
    return () => { active = false }
  }, [username])
  const recent = form && form.username === username ? form.results : null
  useEffect(() => {
    if (!username) return
    let active = true
    void (async () => {
      const profile = await loadProfileByUsername(username)
      if (!profile) { if (active) setState({ username, summary: null, h2h: [], error: 'Player not found.' }); return }
      const self = profile.id === me
      const [summary, h2h] = await Promise.all([loadSummary(profile, self), me && !self ? loadHistory(me, 50, profile.id).catch(() => []) : Promise.resolve([])])
      if (active) setState({ username, summary, h2h, error: null })
    })().catch(() => { if (active) setState({ username, summary: null, h2h: [], error: 'Could not load this player.' }) })
    return () => { active = false }
  }, [username, me])
  if (current?.error) return <div className="profile-v3"><div className="profile-main"><Alert>{current.error}</Alert><Link to="/leaderboard" className="button button-outline">BACK TO LEADERBOARD</Link></div></div>
  if (!current?.summary) return <Loader label="LOADING PLAYER…" />
  const { summary, h2h } = current
  const name = summary.profile.username.toUpperCase()
  const wins = h2h.filter((h) => h.result === 'W').length, losses = h2h.filter((h) => h.result === 'L').length
  const last = h2h[0]
  return <div className="profile-v3 public">
    <div className="license-col">
      <PlayerLicense summary={summary} tone="red" />
      <Link to="/leaderboard" className="button button-outline">BACK TO LEADERBOARD</Link>
      {h2h.length > 0 && <div className="h2h-card"><span className="mono-label">YOU VS {name}</span><strong>{wins} – {losses}</strong><span>Last met {ago(last.completedAt)} · {last.result === 'W' ? 'you won' : last.result === 'L' ? 'they won' : 'draw'}{last.rounds ? ` ${Math.max(...last.rounds)}–${Math.min(...last.rounds)}` : ''}</span></div>}
    </div>
    <div className="profile-main">
      <h1 className="sr-only">{summary.profile.display_name}</h1>
      <p className="profile-handle sr-only">@{summary.profile.username}</p>
      <StatsGrid title={`${name} · STATS`} cells={statCells(summary, null, false)} />
      {recent && recent.length > 0 && <section className="form-strip last-ten" aria-label={`Last ${recent.length} results`}><header><h2>LAST {recent.length}</h2><span className="mono-label">{recent.filter((r) => r.result === 'W').length} W · {recent.filter((r) => r.result === 'L').length} L · NEWEST FIRST</span></header><ol>{recent.map((r, i) => <li key={i} className={`res-${r.result}`} title={new Date(r.played_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}>{r.result}</li>)}</ol></section>}
      {h2h.length > 0 && <section className="h2h-rows"><header className="form-strip"><header><h2>YOUR MATCHES VS {name}</h2><span className="mono-label">{wins} W · {losses} L</span></header></header><MatchRows history={h2h} limit={5} /></section>}
    </div>
  </div>
}
