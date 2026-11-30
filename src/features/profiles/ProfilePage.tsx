import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../auth/store'
import { Alert } from '../../components/ui/Feedback'
import { Loader } from '../../components/ui/Loader'
import { loadHistory, loadSummary, type HistoryEntry, type ProfileRow, type Summary } from './data'
import { FormStrip, MatchRows, PlayerLicense, StatsGrid } from './License'
import { statCells } from './stats'

/** V3 / 08 Profile: duelist license, stats grid, last 20 and recent matches. */
export default function ProfilePage() {
  const { session, profile } = useAuth()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [history, setHistory] = useState<HistoryEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!session || !profile) return
    let active = true
    const row: ProfileRow = { id: profile.id, username: profile.username, display_name: profile.display_name, avatar_url: profile.avatar_url, bio: (profile as unknown as { bio?: string }).bio ?? '', created_at: profile.created_at }
    void loadSummary(row, true).then((s) => { if (active) setSummary(s) }).catch(() => { if (active) setError('Your profile could not load. Please refresh to try again.') })
    void loadHistory(profile.id, 20).then((h) => { if (active) setHistory(h) }).catch((e) => { if (active) { setHistory([]); setError(e instanceof Error ? e.message : 'Match history could not load.') } })
    return () => { active = false }
  }, [session, profile])
  if (!summary) return error ? <div className="profile-v3"><Alert>{error}</Alert></div> : <Loader label="LOADING PROFILE…" />
  return <div className="profile-v3">
    <div className="license-col"><PlayerLicense summary={summary} /><Link to="/profile/edit" className="button button-outline">EDIT PROFILE</Link></div>
    <div className="profile-main">
      {error && <Alert>{error}</Alert>}
      <StatsGrid title="STATS GRID" cells={statCells(summary, history, true)} />
      {history === null ? <p className="muted-line" role="status">Loading match history…</p> : history.length ? <>
        <FormStrip history={history} />
        <MatchRows history={history} limit={3} />
        <Link to="/profile/history" className="view-all">VIEW ALL MATCHES <ArrowRight size={14} aria-hidden="true" /></Link>
      </> : <div className="empty-panel"><p>No completed matches yet. Invite a friend to start your first race.</p><Link to="/play" className="button">PLAY NOW</Link></div>}
    </div>
  </div>
}
