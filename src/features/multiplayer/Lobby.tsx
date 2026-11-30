import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Avatar } from '../../components/Avatar'
import { appUrl } from '../../lib/supabase'
import { Segment } from './RoomSetup'
import type { RoomSnapshot } from './types'
import '../../styles/v3/room.css'

interface Props { snapshot: RoomSnapshot; userId: string; now: number; busy: boolean; command: (name: string, payload?: Record<string, string | number | boolean>) => Promise<void>; start: () => Promise<void>; leave: () => void }

// Same options as the room setup panel (game_rooms check constraints).
const MODES = [['classic', 'CLASSIC RACE'], ['battle', 'BATTLE']] as const
const DIFFICULTIES = [['easy', 'EASY'], ['medium', 'MEDIUM'], ['hard', 'HARD']] as const
const TIME_LIMITS = [[180, '3 MIN'], [300, '5 MIN'], [600, '10 MIN']] as const
const online = (lastSeen: string, now: number) => now - Date.parse(lastSeen) < 15000

/** V3 / 07 Private room lobby (and M / 07). Same commands as before: ready, settings, start, leave. */
export function Lobby({ snapshot: s, userId, now, busy, command, start, leave }: Props) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ mode: s.room.mode as 'classic' | 'battle', difficulty: s.room.difficulty as 'easy' | 'medium' | 'hard', time_limit: s.room.time_limit as 180 | 300 | 600 })
  const host = s.room.host_id === userId
  const me = s.players.find((p) => p.user_id === userId)!
  const rival = s.players.find((p) => p.user_id !== userId)
  const allReady = s.players.length === 2 && s.players.every((p) => p.ready && online(p.last_seen, now))
  const ranked = Boolean((s.room as typeof s.room & { ranked?: boolean }).ranked)
  const startAttempted = useRef(false)
  useEffect(() => { if (ranked && host && allReady && !busy && !startAttempted.current) { startAttempted.current = true; void start() } }, [ranked, host, allReady, busy, start])
  const link = appUrl(`/room/${s.room.code}`)
  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopyState('copied') }
    catch { setCopyState('failed') }
  }
  async function saveSettings() {
    await command('settings', { mode: draft.mode, difficulty: draft.difficulty, time_limit: draft.time_limit })
    setEditing(false)
  }
  const code = s.room.code.toUpperCase()
  const slot = (player: typeof me | undefined, mine: boolean) => {
    if (!player) return <article className="lobby-slot is-open"><span className="slot-empty" aria-hidden="true">2P</span><h2>OPEN SEAT</h2><p className="mono-label">SHARE THE CODE TO INVITE A RIVAL</p><span className="ready-chip waiting">WAITING…</span></article>
    const connected = online(player.last_seen, now)
    return <article className={`lobby-slot ${mine ? 'is-you' : 'is-rival'}${player.ready ? ' is-ready' : ''}`} aria-label={`${player.display_name}${mine ? ' (you)' : ''}`}>
      <Avatar name={player.username} url={player.avatar_url} tone={mine ? 'blue' : 'red'} size={96} />
      <h2>{player.username.toUpperCase()}{mine && <small> (YOU)</small>}</h2>
      <p className="mono-label">{player.user_id === s.room.host_id ? 'HOST' : 'GUEST'} · <span className={connected ? 'green' : 'yellow'}>{connected ? 'CONNECTED' : 'AWAITING CONNECTION'}</span></p>
      {mine
        ? <button className={`ready-chip${me.ready ? ' ready' : ' waiting'}`} disabled={busy} onClick={() => void command('ready', { ready: !me.ready })} aria-pressed={me.ready}>{me.ready ? <><Check size={16} aria-hidden="true" /> READY</> : 'I’M READY'}</button>
        : <span className={`ready-chip${player.ready ? ' ready' : ' waiting'}`}>{player.ready ? <><Check size={16} aria-hidden="true" /> READY</> : 'WAITING…'}</span>}
    </article>
  }

  return <div className="lobby-v3">
    <section className="lobby-code" aria-label="Room code">
      <span className="mono-label yellow">{ranked ? 'RANKED MATCH · AUTO START' : 'ROOM CODE · SHARE IT'}</span>
      <div className="code-tiles" role="img" aria-label={`Room code ${code}`}>{code.split('').map((ch, i) => <span key={i} className={i >= code.length / 2 ? 'hot' : ''} aria-hidden="true">{ch}</span>)}</div>
      <div className="invite-row">
        <button className="invite-copy" onClick={() => void copy()}>{copyState === 'copied' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}{copyState === 'copied' ? 'COPIED!' : copyState === 'failed' ? 'SELECT AND COPY THE LINK' : 'COPY INVITE LINK'}</button>
        <input className="invite-link" aria-label="Invitation link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
      </div>
    </section>

    <div className="lobby-slots">{slot(me, true)}<span className="lobby-vs" aria-hidden="true">VS</span>{slot(rival, false)}</div>

    {editing && host && <section className="lobby-settings" aria-label="Match settings">
      <Segment name="mode" legend="MODE" options={MODES} value={draft.mode} onChange={(mode) => setDraft({ ...draft, mode })} />
      <Segment name="difficulty" legend="DIFFICULTY" options={DIFFICULTIES} value={draft.difficulty} onChange={(difficulty) => setDraft({ ...draft, difficulty })} />
      <Segment name="time_limit" legend="TIME LIMIT" options={TIME_LIMITS} value={draft.time_limit} onChange={(time_limit) => setDraft({ ...draft, time_limit })} />
      <p className="setup-note">Changing settings clears both ready states.</p>
      <div className="lobby-settings-actions"><button className="button" disabled={busy} onClick={() => void saveSettings()}>SAVE SETTINGS</button><button className="button button-outline" onClick={() => setEditing(false)}>CANCEL</button></div>
    </section>}

    <footer className="lobby-bar">
      <div className="lobby-rules"><span className="mono-label">RULES{host && !ranked ? '' : ' · SET BY HOST'}</span>
        <div><span className="tag tag-muted">{s.room.mode === 'battle' ? 'BATTLE' : 'CLASSIC RACE'}</span><span className="tag tag-muted">{s.room.difficulty.toUpperCase()}</span><span className="tag tag-muted">{s.room.mode === 'battle' ? 'BEST OF 3' : '1 ROUND'}</span><span className="tag tag-muted">{s.room.time_limit / 60} MIN</span>
          {host && !ranked && !editing && <button className="text-link edit-rules" onClick={() => setEditing(true)}>EDIT</button>}</div>
      </div>
      <p className="lobby-hint">{ranked ? 'Ranked matches start automatically when both players are ready.' : host ? 'Match starts when both players are ready.' : 'Once both players are ready, the host starts the match.'}</p>
      <div className="lobby-actions">
        <button className="button button-outline" onClick={leave} disabled={busy}>LEAVE ROOM</button>
        {host && <button className="button button-gold" disabled={busy || !allReady} onClick={() => void start()}>{busy ? 'PLEASE WAIT…' : 'START MATCH'}</button>}
      </div>
    </footer>
  </div>
}
