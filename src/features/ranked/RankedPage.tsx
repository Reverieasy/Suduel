import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/store'
import { Alert } from '../../components/ui/Feedback'
import { emblemForTier, rankLabel } from '../../components/ui/kit'
import { cancelRankedQueue, enterRankedQueue, rankedQueueStatus } from './api'
import { useMyRating } from './useMyRating'
import '../../styles/v3/ranked.css'

type Queue = Awaited<ReturnType<typeof enterRankedQueue>>
// Real rules as queue tips (rules.ts values).
const TIPS = ['Tip: Fog hides their whole board for 5 seconds.', 'Tip: a full box pays 2 energy; rows and columns pay 1.', 'Tip: Shield blocks the next attack within 20 seconds.', 'Tip: every 3 mistakes gives your rival +1 energy.', 'Tip: Freeze leaves 3 seconds of immunity after it ends.']
const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

/**
 * V3 / 03 searching, 51 ready to queue, 52 match found, 53 error. Matchmaking logic is unchanged:
 * the page enters the queue on open, polls every 2s, opens the room when matched and can cancel or search again.
 */
export default function RankedPage() {
  const navigate = useNavigate(); const session = useAuth((state) => state.session); const profile = useAuth((state) => state.profile)
  const myRating = useMyRating(session?.user.id)
  const [queue, setQueue] = useState<Queue | null>(null); const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(true); const entering = useRef(false)
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    let active = true
    async function enter() { if (entering.current) return; entering.current = true; try { const result = await enterRankedQueue(); if (active) setQueue(result) } catch (failure) { if (active) setError(failure instanceof Error ? failure.message : 'Ranked matchmaking is unavailable.') } finally { entering.current = false; if (active) setBusy(false) } }
    void enter(); return () => { active = false }
  }, [])
  useEffect(() => {
    if (queue?.status !== 'queued') return
    let active = true
    const timer = window.setInterval(() => { void rankedQueueStatus().then((result) => { if (!active) return; setQueue(result); if (result.status === 'matched' && result.room_code) navigate(`/room/${result.room_code}`) }).catch(() => undefined) }, 2000)
    return () => { active = false; window.clearInterval(timer) }
  }, [queue?.status, navigate])
  useEffect(() => { if (queue?.status === 'matched' && queue.room_code) navigate(`/room/${queue.room_code}`) }, [queue?.status, queue?.room_code, navigate])
  // Presentation only: a local count-up while queued.
  useEffect(() => {
    if (queue?.status !== 'queued') return
    const started = Date.now()
    const timer = window.setInterval(() => setElapsed(Date.now() - started), 1000)
    return () => window.clearInterval(timer)
  }, [queue?.status])
  async function cancel() { setBusy(true); try { setQueue(await cancelRankedQueue()) } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not cancel the queue.') } finally { setBusy(false) } }
  function search() { setError(null); setBusy(true); void enterRankedQueue().then(setQueue).catch((failure) => setError(failure instanceof Error ? failure.message : 'Ranked matchmaking is unavailable.')).finally(() => setBusy(false)) }
  if (!session) return null

  const state: 'connecting' | 'searching' | 'found' | 'ready' | 'error' = error ? 'error' : queue?.status === 'matched' ? 'found' : queue?.status === 'queued' ? 'searching' : !queue && busy ? 'connecting' : 'ready'
  const rating = queue?.rating ?? myRating?.rating ?? null
  const tier = myRating && emblemForTier(myRating.rank_tier).tier !== 'unranked' ? rankLabel(emblemForTier(myRating.rank_tier).tier, null) : null
  const username = (profile?.username ?? 'PLAYER').toUpperCase()

  return <div className={`ranked-v3 state-${state}`}>
    <div className="ranked-split" aria-hidden="true"><span className="split-you" /><span className="split-seam" /><span className="split-rival" /></div>
    <section className="ranked-you" aria-label="You">
      <span className="ranked-avatar you">{username.slice(0, 2)}</span>
      <span className="mono-label">PLAYER 1</span>
      <h2>{username}</h2>
      <div className="ranked-tags">{rating !== null && <span>{rating.toLocaleString('en-US')}</span>}{tier && <span>{tier}</span>}</div>
    </section>
    <span className="ranked-vs" aria-hidden="true">VS</span>
    <section className="ranked-rival" aria-live="polite">
      {state === 'searching' || state === 'connecting' ? <>
        <span className="mono-label">PLAYER 2</span>
        <h1 className="ranked-q">{state === 'connecting' ? 'CONNECTING…' : <><span aria-hidden="true">? ? ? ? ?</span><span className="sr-only">Finding a fair match</span></>}</h1>
        <p className="ranked-sub">{state === 'connecting' ? 'Joining ranked matchmaking.' : 'Searching within a rating window that widens only when needed.'}</p>
      </> : state === 'found' ? <>
        <span className="ranked-avatar rival" aria-hidden="true">?</span>
        <span className="mono-label">PLAYER 2 · RIVAL FOUND</span>
        <h1>YOUR RIVAL<br />IS READY.</h1>
        {queue?.opponent_rating != null && <div className="ranked-tags rival"><span>{queue.opponent_rating.toLocaleString('en-US')}</span></div>}
      </> : state === 'error' ? <>
        <span className="mono-label">RANKED · ERROR</span>
        <h1>NO RIVAL<br />THIS TIME.</h1>
        <Alert>{error}</Alert>
        <div className="ranked-actions"><button className="button button-gold" disabled={busy} onClick={search}>TRY AGAIN</button><Link to="/practice" className="button button-outline">PRACTICE INSTEAD</Link></div>
      </> : <>
        <span className="mono-label">RANKED · SEASON 01</span>
        <h1>READY<br />TO QUEUE?</h1>
        <p className="ranked-sub">Battle · best of 3{rating !== null ? ` · matched near ${rating.toLocaleString('en-US')}` : ''}.</p>
        <div className="ranked-actions"><button className="button button-gold" disabled={busy} onClick={search}>FIND RANKED MATCH</button><Link to="/how-to-play" className="button button-outline">HOW RANKED WORKS</Link></div>
      </>}
    </section>
    <footer className="ranked-bar">
      <div className="ranked-clock"><span className="mono-label">{state === 'found' ? 'MATCH FOUND' : state === 'searching' ? 'IN QUEUE' : state === 'error' ? 'QUEUE STOPPED' : 'QUEUE'}</span><strong>{state === 'searching' || state === 'found' ? mmss(elapsed) : '–:––'}</strong></div>
      <dl className="ranked-facts"><div><dt>RANGE</dt><dd>NEAR {rating !== null ? rating.toLocaleString('en-US') : 'YOUR'} RATING</dd></div><div><dt>MODE</dt><dd>RANKED · BATTLE</dd></div></dl>
      <p className="ranked-tip">{state === 'found' ? '' : TIPS[Math.floor(elapsed / 8000) % TIPS.length]}</p>
      {state === 'searching' && <button className="button button-outline" disabled={busy} onClick={() => void cancel()}>CANCEL</button>}
      {state === 'found' && <span className="found-chip">YOUR RIVAL IS READY · OPENING THE ROOM</span>}
    </footer>
  </div>
}
