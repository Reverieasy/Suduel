import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { MessageSquare } from 'lucide-react'
import { useAuth } from '../auth/store'
import { Avatar } from '../../components/Avatar'
import { Alert } from '../../components/ui/Feedback'
import { Loader } from '../../components/ui/Loader'
import { OnlineCount } from '../presence/OnlinePlayers'
import { createPost, loadFeed, toggleReaction } from './api'
import '../../styles/v3/social.css'

type Comment = { id: string; body: string; created_at: string; profiles: { username: string; display_name: string } | null }
type Post = { id: string; body: string; kind: string; created_at: string; author_id: string; profiles: { username: string; display_name: string; avatar_url: string | null } | null; post_reactions: { user_id: string }[]; post_comments?: Comment[] }
// Filters map to the post kinds the database supports.
const FILTERS: [string, string][] = [['all', 'ALL POSTS'], ['match_highlight', 'MATCH HIGHLIGHTS'], ['achievement', 'ACHIEVEMENTS'], ['rank_promotion', 'RANK UPS'], ['text', 'POSTS']]
const KIND: Record<string, string> = { text: 'POST', match_highlight: 'MATCH HIGHLIGHT', achievement: 'ACHIEVEMENT', rank_promotion: 'RANK UP' }
const ago = (iso: string, now: number) => {
  const m = Math.max(1, Math.round((now - Date.parse(iso)) / 60000))
  return m < 60 ? `${m} MIN AGO` : m < 1440 ? `${Math.round(m / 60)} HR AGO` : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()
}

/** V3 / 12 Community · The Wall. Daily Grid, challenges and friends are design concepts and stay out until they exist. */
export default function CommunityPage() {
  const { session, profile } = useAuth()
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [loadedAt, setLoadedAt] = useState(0)
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function refresh() { const data = await loadFeed() as Post[]; setLoadedAt(Date.now()); setPosts(data) }
  useEffect(() => {
    let active = true
    void loadFeed().then((data) => { if (active) { setLoadedAt(Date.now()); setPosts(data as Post[]) } }).catch((failure) => { if (active) { setPosts([]); setError(failure instanceof Error ? failure.message : 'Community unavailable.') } })
    return () => { active = false }
  }, [])
  const shown = useMemo(() => (posts ?? []).filter((p) => filter === 'all' || p.kind === filter), [posts, filter])
  async function post() {
    if (!body.trim() || busy) return
    setBusy(true); setError(null)
    try { await createPost('text', body.trim()); setBody(''); await refresh() } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not publish post.') } finally { setBusy(false) }
  }
  async function react(item: Post) {
    if (!session) return
    const reacted = item.post_reactions.some((r) => r.user_id === session.user.id)
    try {
      await toggleReaction(item.id, session.user.id, reacted)
      setPosts((current) => current && current.map((p) => p.id === item.id ? { ...p, post_reactions: reacted ? p.post_reactions.filter((r) => r.user_id !== session.user.id) : [...p.post_reactions, { user_id: session.user.id }] } : p))
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Reaction failed.') }
  }
  if (posts === null) return <Loader label="LOADING COMMUNITY…" />
  return <div className="wall">
    <section className="wall-feed" aria-label="Community feed">
      <h1 className="sr-only">Community</h1>
      <form className="composer-v3" onSubmit={(e) => { e.preventDefault(); void post() }}>
        <Avatar name={profile?.username ?? 'ME'} url={profile?.avatar_url} size={44} />
        <label className="sr-only" htmlFor="composer">Write a post</label>
        <input id="composer" value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder="Post a result, a challenge, or a brag…" />
        <button className="button" type="submit" disabled={!body.trim() || busy}>{busy ? 'POSTING…' : 'POST'}</button>
      </form>
      {error && <Alert>{error}</Alert>}
      {!shown.length && <div className="empty-panel"><p>{filter === 'all' ? 'No posts yet. Start the wall.' : 'Nothing here yet.'}</p></div>}
      {shown.map((p) => {
        const author = p.profiles, reacted = !!session && p.post_reactions.some((r) => r.user_id === session.user.id), comments = p.post_comments ?? []
        return <article className="wall-post" key={p.id}>
          <header><Avatar name={author?.username ?? 'PLAYER'} url={author?.avatar_url} tone={p.author_id === session?.user.id ? 'blue' : 'red'} size={44} />
            <div>{author ? <Link to={`/players/${encodeURIComponent(author.username)}`}><b>{author.username.toUpperCase()}</b></Link> : <b>PLAYER</b>}<small>{ago(p.created_at, loadedAt)} · {KIND[p.kind] ?? 'POST'}</small></div></header>
          <p className="wall-body">{p.body}</p>
          <footer>
            <button className={`gg${reacted ? ' is-on' : ''}`} aria-pressed={reacted} onClick={() => void react(p)} disabled={!session}>GG <b>{p.post_reactions.length}</b></button>
            <button className="comments-toggle" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)} disabled={!comments.length}><MessageSquare size={16} aria-hidden="true" /> {comments.length}<span className="sr-only"> comments</span></button>
          </footer>
          {open === p.id && <ul className="wall-comments">{comments.map((c) => <li key={c.id}><b>{c.profiles?.username ?? 'player'}</b> {c.body}</li>)}</ul>}
        </article>
      })}
    </section>
    <aside className="wall-side" aria-label="Filters">
      <section className="side-card"><h2>THE WALL</h2><div className="wall-filters" role="radiogroup" aria-label="Filter posts">{FILTERS.map(([value, label]) => <button key={value} role="radio" aria-checked={filter === value} className={filter === value ? 'is-on' : ''} onClick={() => setFilter(value)}>{label}</button>)}</div></section>
      <section className="side-card live-card"><OnlineCount className="mono-label green" /><p>Keep it friendly. Posts are public to signed-in players.</p></section>
    </aside>
  </div>
}
