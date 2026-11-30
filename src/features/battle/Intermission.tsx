import { useEffect } from 'react'
import type { RoomSnapshot } from '../multiplayer/types'
import { audioManager } from '../audio/manager'
import { useAnnouncement } from '../../lib/useAnnouncement'
import '../../styles/v3/results.css'

/** Series score card used by intermissions (frames 57–61): names, round wins and best-of-3 pips. */
export function SeriesScore({ snapshot: s, userId }: { snapshot: RoomSnapshot; userId: string }) {
  const me = s.players.find((p) => p.user_id === userId), rival = s.players.find((p) => p.user_id !== userId)
  const mine = s.battle?.score.find((p) => p.user_id === userId)?.rounds_won ?? 0, theirs = s.battle?.score.find((p) => p.user_id !== userId)?.rounds_won ?? 0
  const pips = [...Array(mine).fill('blue'), ...Array(theirs).fill('red')].concat(Array(3).fill('')).slice(0, 3)
  return <div className="series-score" role="img" aria-label={`Series score. You ${mine}, ${rival?.username ?? 'rival'} ${theirs}. Best of 3.`}>
    <div className="blue"><span>{me?.username.toUpperCase()}</span><strong>{mine}</strong></div>
    <div className="series-pips" aria-hidden="true"><small>BEST OF 3</small><span>{pips.map((tone, i) => <i key={i} className={tone} />)}</span></div>
    <div className="red"><span>{rival?.username.toUpperCase()}</span><strong>{theirs}</strong></div>
  </div>
}

/** V3 / 57–61 intermissions. Commands are unchanged: next_ready, then start when both are ready. */
export function Intermission({ snapshot: s, userId, busy, command, start }: { snapshot: RoomSnapshot; userId: string; busy: boolean; command: (name: string, payload?: Record<string, string | number | boolean>) => Promise<void>; start: () => Promise<void> }) {
  const match = s.match!, won = match.winner_id === userId, draw = !match.winner_id, timeout = match.outcome === 'timeout'
  const ready = s.progress.find((p) => p.user_id === userId)?.rematch === 'accepted'
  const rivalReady = s.progress.find((p) => p.user_id !== userId)?.rematch === 'accepted'
  const both = s.progress.every((p) => p.rematch === 'accepted')
  const rival = s.players.find((p) => p.user_id !== userId)?.username.toUpperCase() ?? 'YOUR RIVAL'
  const winnerName = won ? 'You' : rival
  const tied = (s.battle?.score ?? []).every((p) => p.rounds_won === 1)
  useEffect(() => { audioManager.play('round_end', `round-end:${match.id}`) }, [match.id])
  const tone = timeout ? 'orange' : draw ? 'yellow' : won ? 'blue' : 'red'
  const kicker = timeout ? `ROUND ${match.round_number} · CLOCK HIT ZERO` : draw ? `ROUND ${match.round_number} · DRAW` : `ROUND ${match.round_number} COMPLETE`
  const title = timeout ? 'TIME’S UP.' : draw ? 'ROUND DRAWN.' : won ? 'ROUND WON.' : 'RIVAL TAKES THE ROUND.'
  const sub = timeout
    ? draw ? 'The clock ran out with equal confirmed progress. The round replays with a fresh grid.' : `The clock ran out before either grid was finished. ${winnerName} had more correct cells and ${won ? 'take' : 'takes'} the round.`
    : draw ? 'Dead even. The round replays with a fresh grid.'
      : won ? `You filled the grid first.${tied ? ' It all comes down to round 3.' : ''}` : `${rival} finished first.${tied ? ' It all comes down to round 3.' : ''}`
  const spoken = useAnnouncement(`${title} ${sub}`)
  return <section className={`intermission-v3 tone-${tone}`}><p className="sr-only" aria-live="polite" aria-atomic="true">{spoken}</p>
    <span className="mono-label">{kicker}</span>
    <h2 className="big-title">{title}</h2>
    <p className="intermission-sub">{sub}</p>
    <SeriesScore snapshot={s} userId={userId} />
    {both ? <button className="button button-gold intermission-cta" disabled={busy} onClick={() => void start()}>START {draw ? 'ROUND REPLAY' : 'NEXT ROUND'}</button>
      : ready ? <div className="waiting-box" role="status"><b><i aria-hidden="true" />WAITING FOR YOUR RIVAL…</b><small><i aria-hidden="true" />YOU: READY</small></div>
        : <button className={`button intermission-cta cta-${tone}`} disabled={busy} onClick={() => void command('next_ready', { match_id: match.id })}>READY FOR {draw ? 'REPLAY' : 'NEXT ROUND'}</button>}
    {!both && !ready && <p className="intermission-note">{draw ? 'Drawn rounds do not count toward the best of 3' : 'New grid · same difficulty · energy resets'}{rivalReady && <b className="rival-ready"> · {rival}: READY</b>}</p>}
  </section>
}
