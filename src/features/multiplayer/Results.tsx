import { useEffect, useState } from 'react'
import { audioManager } from '../audio/manager'
import { Link } from 'react-router'
import { Avatar } from '../../components/Avatar'
import { Modal } from '../../components/Modal'
import { formatTime } from '../sudoku/game'
import { type RoomSnapshot } from './types'
import { DISCONNECT_GRACE_MS } from '../battle/rules'
import '../../styles/v3/results.css'

interface Props { snapshot: RoomSnapshot; userId: string; now?: number; busy: boolean; command: (name: string, payload?: Record<string, string | number | boolean>) => Promise<void>; start: () => Promise<void> }
type Row = { label: string; mine: number; theirs: number; show?: (n: number) => string }

/** V3 / 04, 05, 62, 63 results and 64–65 rematch. Commands are unchanged (rematch_request / _accept / _decline, then start). */
export function Results({ snapshot: s, userId, now, busy, command, start }: Props) {
  const match = s.match!, own = s.progress.find((p) => p.user_id === userId)!, other = s.progress.find((p) => p.user_id !== userId)!
  const me = s.players.find((p) => p.user_id === userId)!, rivalPlayer = s.players.find((p) => p.user_id !== userId)!
  const rival = rivalPlayer.username.toUpperCase()
  const battle = !!s.battle
  const outcome = s.battle?.series.outcome ?? match.outcome
  const winner = s.battle ? s.battle.series.winner_id : match.winner_id
  const won = winner === userId, draw = !winner
  const conceded = outcome === 'forfeit' && !won && !draw
  // The rival stops polling (and refreshing last_seen) once they leave the results page.
  const rivalGone = now !== undefined && now - Date.parse(rivalPlayer.last_seen) > 15000
  const [dismissed, setDismissed] = useState<string | null>(null)
  useEffect(() => {
    audioManager.play('round_end', `round-end:${match.id}`)
    audioManager.play(draw ? 'draw' : won ? 'victory' : 'defeat', `result:${s.battle?.series.id ?? match.id}`)
  }, [match.id, s.battle?.series.id, won, draw])
  const canStart = s.progress.every((p) => ['requested', 'accepted'].includes(p.rematch))
  async function accept() { try { await command('rematch_accept', { match_id: match.id }); await start() } catch { /* The room displays command failures. */ } }
  const request: typeof command = async (...args) => { try { await command(...args) } catch { /* The room displays command failures. */ } }

  // Presentation-only numbers from the snapshot. Battle stats cover the final round (that's what the server keeps per match).
  const empty = match.clues.filter((n) => n === 0).length, clueCount = 81 - empty
  const elapsed = (p: typeof own) => p.completed_at ? Date.parse(p.completed_at) - Date.parse(match.started_at) : null
  const mine = s.battle?.score.find((p) => p.user_id === userId)?.rounds_won ?? 0, theirs = s.battle?.score.find((p) => p.user_id !== userId)?.rounds_won ?? 0
  const bp = (id: string) => s.battle?.players.find((p) => p.user_id === id)
  const myTime = elapsed(own), rivalTime = elapsed(other)
  const played = Math.max(0, Math.min(Date.parse(own.completed_at ?? match.completed_at ?? match.ends_at), Date.parse(match.ends_at)) - Date.parse(match.started_at))
  const rows: Row[] = [
    { label: 'TIME TO FILL', mine: myTime ?? 0, theirs: rivalTime ?? 0, show: (n) => n ? formatTime(n) : '—' },
    { label: 'CELLS FILLED', mine: clueCount + own.correct_cells, theirs: clueCount + other.correct_cells, show: (n) => `${n}/81` },
    { label: 'MISTAKES', mine: own.mistakes, theirs: other.mistakes },
    ...(battle ? [
      { label: 'ATTACKS SENT', mine: bp(userId)?.skills_cast ?? 0, theirs: bp(rivalPlayer.user_id)?.skills_cast ?? 0 },
      { label: 'ATTACKS BLOCKED', mine: bp(userId)?.attacks_blocked ?? 0, theirs: bp(rivalPlayer.user_id)?.attacks_blocked ?? 0 },
      { label: 'ENERGY EARNED', mine: bp(userId)?.energy_generated ?? 0, theirs: bp(rivalPlayer.user_id)?.energy_generated ?? 0 },
    ] : []),
  ]

  const tone = conceded ? 'muted' : draw ? 'cyan' : won ? 'yellow' : 'red'
  const classicFastest = !battle && won && outcome === 'solved'
  const [line1, line2] = conceded ? [battle ? 'SERIES' : 'MATCH', 'CONCEDED.'] : draw ? ['A MATCHED', 'MIND.'] : won ? classicFastest ? ['FASTEST', 'FILL.'] : ['YOU', 'WIN.'] : ['SO', 'CLOSE.']
  const ghost = draw ? 'TIE' : won ? 'WIN' : 'GG'
  const kicker = conceded ? battle ? 'SERIES OVER · FORFEIT' : 'CLASSIC RACE · FORFEIT' : battle
    ? draw ? 'SERIES OVER · DRAW' : `MATCH OVER · ${mine}–${theirs}${outcome === 'timeout' ? ' · TIME’S UP' : ''}`
    : `CLASSIC RACE · 1 ROUND · ${outcome === 'timeout' ? 'TIME’S UP' : formatTime(played)}`
  const left = (p: typeof own) => empty - p.correct_cells
  const sub = outcome === 'forfeit' ? won ? `${rival} forfeited the ${battle ? 'series' : 'match'}.` : `You forfeited the ${battle ? 'series' : 'match'}.`
    : outcome === 'timeout' ? draw ? 'Time ran out with equal confirmed progress. Nobody gains the win.' : won ? `Time ran out. You had more correct cells than ${rival}.` : `Time ran out. ${rival} had more correct cells.`
      : outcome !== 'solved' ? won ? `${rival} didn’t reconnect in time.` : 'You didn’t reconnect in time.'
        : draw ? 'Nothing separated you two this time.'
          : battle ? won ? `Took the series ${mine}–${theirs}.` : `${rival} took the series ${theirs}–${mine}.`
            : won ? `You filled the grid first. ${rival} had ${left(other)} cell${left(other) === 1 ? '' : 's'} left. No attacks, just speed.` : `${rival} finished first. You had ${left(own)} cell${left(own) === 1 ? '' : 's'} left.`
  const how = outcome === 'solved' ? 'The first complete grid was verified by the server.' : outcome === 'timeout' ? 'The clock hit zero, so the server compared confirmed correct cells.' : conceded ? battle ? `You left during round ${match.round_number}. Forfeiting concedes the whole series.` : 'You left the race. Forfeiting concedes the match.' : outcome === 'forfeit' ? `Ended by forfeit. Forfeiting concedes the whole ${battle ? 'series' : 'match'}.` : `Ended after the ${DISCONNECT_GRACE_MS / 1000}-second reconnect grace period.`

  // Phase 4: requests expire 30s after they're sent (server-enforced). Older snapshots without the timestamp show no bar.
  const REMATCH_WINDOW_MS = 30000
  const requestedAt = (p: typeof own) => (p as typeof own & { rematch_requested_at?: string | null }).rematch_requested_at
  const leftMs = (p: typeof own) => { const at = requestedAt(p); return at && now !== undefined ? Math.max(0, REMATCH_WINDOW_MS - (now - Date.parse(at))) : null }
  const theirLeft = leftMs(other), myLeft = leftMs(own)
  const rivalAsked = other.rematch === 'requested' && own.rematch === 'none' && !rivalGone && theirLeft !== 0
  const youAskedRaw = own.rematch === 'requested' && other.rematch !== 'requested' && other.rematch !== 'accepted'
  const requestExpired = youAskedRaw && myLeft === 0
  const youAsked = youAskedRaw && !requestExpired
  const declined = other.rematch === 'declined' || own.rematch === 'declined'
  const settings = `${battle ? 'Battle' : 'Classic Race'} · ${match.difficulty.charAt(0).toUpperCase()}${match.difficulty.slice(1)} · ${battle ? 'best of 3' : '1 round'} · same rules`
  const askKey = `${match.id}:${rivalAsked ? 'in' : youAsked ? 'out' : ''}`
  const primary = rivalGone ? <button className="button button-outline" disabled>RIVAL LEFT</button>
    : conceded && !rivalAsked && !canStart ? null
    : canStart ? <button className="button button-gold" disabled={busy} onClick={() => void start()}>START REMATCH</button>
    : rivalAsked ? <button className="button button-gold" disabled={busy} onClick={() => void accept()}>REMATCH</button>
      : youAsked ? <button className="button button-gold" disabled>REQUEST SENT</button>
        : <button className={`button ${won || draw ? 'button-gold' : 'button-red'}`} disabled={busy} onClick={() => void request('rematch_request', { match_id: match.id })}>{won || draw ? 'REMATCH' : 'RUN IT BACK'}</button>

  return <section className={`results-v3 tone-${tone}`}>
    <div className="results-main">
      <span className="result-ghost" aria-hidden="true">{ghost}</span>
      <span className="mono-label result-kicker result-score">{kicker}</span>
      <h1 className="result-title"><span>{line1}</span> <span className="accent">{line2}</span></h1>
      <p className="result-sub">{sub}</p>
      <div className="result-actions">{primary}<Link to="/play" className="button button-outline">NEW MATCH</Link><Link to="/" className="button button-outline">MENU</Link></div>
      {requestExpired && !rivalGone && <p className="result-status" role="status">Request expired. Ask again.</p>}
      {rivalGone && <p className="result-status" role="status">{rival} left the room.{other.rematch === 'requested' ? ' Their rematch request lapsed.' : ''}</p>}
      {declined && !canStart && !rivalGone && <p className="result-status" role="status">{other.rematch === 'declined' ? `${rival} passed on a rematch. You can ask again.` : 'Rematch off. You can ask again.'}</p>}
      {canStart && <p className="result-status" role="status">Both players agreed. Start a fresh puzzle.</p>}
      <Link to="/profile/history" className="text-link result-history">Your match history</Link>
    </div>
    <aside className="h2h" aria-label="Head to head">
      <header><span className="h2h-player"><Avatar name={me.username} url={me.avatar_url} size={48} /><b>{me.username.toUpperCase()}</b></span><span className="mono-label">HEAD TO HEAD</span><span className="h2h-player rival"><b>{rival}</b><Avatar name={rivalPlayer.username} url={rivalPlayer.avatar_url} tone="red" size={48} /></span></header>
      <dl>{rows.map((r) => { const max = Math.max(r.mine, r.theirs, 1), fmt = r.show ?? String; return <div key={r.label} className="h2h-row">
        <dd className="mine">{fmt(r.mine)}</dd><dt>{r.label}</dt><dd className="theirs">{fmt(r.theirs)}</dd>
        <dd className="h2h-bars" aria-hidden="true"><i className="blue" style={{ width: `${r.mine / max * 50}%` }} /><i className="red" style={{ width: `${r.theirs / max * 50}%` }} /></dd>
      </div> })}</dl>
      {battle && <p className="h2h-note">BATTLE STATS · FINAL ROUND ONLY</p>}
    </aside>
    <aside className={`result-callout tone-${conceded ? 'red' : draw ? 'cyan' : 'yellow'}`}><span className="callout-icon" aria-hidden="true">{draw ? '=' : '!'}</span><div><span className="mono-label">{draw ? 'RUN IT BACK?' : 'HOW IT ENDED'}</span><p>{draw ? `A drawn ${battle ? 'series' : 'race'} is rare. Ask ${rival} for a rematch while you are both here.` : how}</p></div></aside>

    {rivalAsked && dismissed !== askKey && <Modal title={battle ? 'ANOTHER SERIES?' : 'ONE MORE ROUND?'} tone="red" mobileSheet={false} onClose={() => setDismissed(askKey)}>
      <div className="rematch-card"><Avatar name={rivalPlayer.username} url={rivalPlayer.avatar_url} tone="red" size={48} /><div><b>{rival} wants a rematch</b><small>{settings}</small></div></div>{theirLeft !== null && <RematchTimer leftMs={theirLeft} tone="red" label={`EXPIRES IN ${Math.ceil(theirLeft / 1000)}s`} />}
      <div className="modal-actions"><button className="button button-gold" disabled={busy} onClick={() => void accept()}>ACCEPT</button><button className="button button-outline" disabled={busy} onClick={() => void request('rematch_decline', { match_id: match.id })}>DECLINE</button></div>
    </Modal>}
    {youAsked && dismissed !== askKey && <Modal title={battle ? 'ANOTHER SERIES?' : 'ONE MORE ROUND?'} tone="gold" mobileSheet={false} onClose={() => setDismissed(askKey)}>
      <div className="rematch-card"><Avatar name={me.username} url={me.avatar_url} size={48} /><div><b>Request sent to {rival}</b><small>{settings}</small></div></div>
      {myLeft !== null ? <RematchTimer leftMs={myLeft} tone="yellow" label={`WAITING FOR ${rival} · ${Math.ceil(myLeft / 1000)}s`} /> : <p className="rematch-wait" role="status">WAITING FOR {rival}…</p>}
      <div className="modal-actions"><button className="button button-outline" disabled={busy} onClick={() => void request('rematch_decline', { match_id: match.id })}>CANCEL REQUEST</button></div>
    </Modal>}
  </section>
}

/** 30-segment countdown (frames 64/65). Text is announced politely; the bar itself is decorative. */
function RematchTimer({ leftMs, tone, label }: { leftMs: number; tone: 'red' | 'yellow'; label: string }) {
  const on = Math.ceil(leftMs / 1000)
  return <div className={`rematch-timer tone-${tone}`}><span className="rematch-bar" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} className={i < on ? 'on' : ''} />)}</span><small role="status" aria-live="off">{label}</small></div>
}
