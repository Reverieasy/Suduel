import { forwardRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { roomCommand } from './api'
import { Alert } from '../../components/ui/Feedback'

export type RoomMode = 'classic' | 'battle'
// Options mirror the game_rooms check constraints (difficulty easy/medium/hard; time_limit 180/300/600).
const DIFFICULTIES = [['easy', 'EASY'], ['medium', 'MEDIUM'], ['hard', 'HARD']] as const
const TIME_LIMITS = [[180, '3 MIN'], [300, '5 MIN'], [600, '10 MIN']] as const

export function Segment<T extends string | number>({ name, legend, options, value, onChange }: { name: string; legend: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return <fieldset className="segment"><legend>{legend}</legend><div className="segment-options">
    {options.map(([v, label]) => <label key={String(v)} className={value === v ? 'is-on' : ''}><input type="radio" name={name} value={String(v)} checked={value === v} onChange={() => onChange(v)} /><span>{label}</span></label>)}
  </div></fieldset>
}

/** V3 / 06 "Private match · setup" panel: create a room or join one with a code. */
export const RoomSetup = forwardRef<HTMLElement, { mode: RoomMode; onModeChange: (mode: RoomMode) => void; signedIn: boolean }>(function RoomSetup({ mode, onModeChange, signedIn }, ref) {
  const navigate = useNavigate()
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy')
  const [timeLimit, setTimeLimit] = useState<180 | 300 | 600>(300)
  const [joining, setJoining] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!signedIn) { navigate(`/login?next=${encodeURIComponent(`/rooms/new?mode=${mode}`)}`); return }
    setBusy(true); setError(null)
    try {
      const snapshot = await roomCommand('create', { mode, difficulty, time_limit: timeLimit })
      navigate(`/room/${snapshot.room.code}`)
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not create the room.') }
    finally { setBusy(false) }
  }
  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code')).trim().toUpperCase()
    if (!/^[A-F0-9]{8}$/.test(code)) { setError('Enter the eight-character room code.'); return }
    navigate(`/room/${code}`)
  }
  return <section ref={ref} className="room-setup-panel" aria-labelledby="room-setup-title" tabIndex={-1}>
    <header><span className="mono-label red">PRIVATE MATCH · SETUP</span><h2 id="room-setup-title">Pick the rules, then send the code.</h2></header>
    <form onSubmit={create}>
      <fieldset disabled={busy} className="setup-fields">
        <Segment name="mode" legend="MODE" options={[['classic', 'CLASSIC RACE'], ['battle', 'BATTLE']] as const} value={mode} onChange={onModeChange} />
        <p className="setup-note">Battle is always best of 3 with attacks. Classic Race is one round.</p>
        <Segment name="difficulty" legend="DIFFICULTY" options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
        <Segment name="time_limit" legend="TIME LIMIT" options={TIME_LIMITS} value={timeLimit} onChange={setTimeLimit} />
        <div className="setup-tags"><span className="tag tag-muted">9×9 GRID</span><span className="tag tag-muted">SAME DIFFICULTY FOR BOTH</span></div>
        <div className="setup-actions">
          <button className="button button-red" type="submit">{busy ? 'CREATING…' : 'CREATE ROOM'}</button>
          <button className="button button-outline" type="button" aria-expanded={joining} aria-controls="join-code" onClick={() => { setJoining(!joining); setError(null) }}>JOIN WITH CODE</button>
        </div>
      </fieldset>
    </form>
    {joining && <form id="join-code" className="join-code" onSubmit={join}>
      <div className="field"><label htmlFor="room-code">ROOM CODE</label><input id="room-code" name="code" placeholder="A1B2C3D4" required minLength={8} maxLength={8} pattern="[a-fA-F0-9]{8}" autoComplete="off" autoFocus className="code-input" /></div>
      <button className="button" type="submit">JOIN ROOM</button>
    </form>}
    {!signedIn && <p className="setup-note">Private rooms need a verified account. <Link to="/login?next=%2Fplay" className="text-link">LOG IN</Link></p>}
    {error && <Alert>{error}</Alert>}
  </section>
})
