import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Eraser, Pencil, Home, LogOut, RefreshCw } from 'lucide-react'
import { Avatar } from '../../components/Avatar'
import { SudokuGrid } from '../sudoku/SudokuGrid'
import { progressPercent, type RoomSnapshot } from './types'
import { BattleHud } from '../battle/BattleHud'
import { AttackFlights, BattleAnnouncements, ScreenEffects } from '../battle/ScreenEffects'
import { MatchTimer } from '../battle/MatchTimer'
import { NumberPad } from '../battle/NumberPad'
import { DISCONNECT_GRACE_MS, unitCells, validKeypad } from '../battle/rules'
import { useFeedback } from '../battle/feedback'
import { audioManager } from '../audio/manager'
import { PHONE, useMediaQuery } from '../../lib/useMediaQuery'
import { ToolsKey, ToolsSheet } from '../battle/MobileTools'
import '../../styles/v3/battle.css'

interface Props { snapshot: RoomSnapshot; userId: string; now: number; busy: boolean; online: boolean; connection?: string; command: (name: string, payload?: Record<string, string | number | boolean>) => Promise<void>; forfeit: () => void; resync?: () => void; chat?: ReactNode }

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 'S'}`

/** V3 / 50 CLASSIC RACE. Same commands and rules as before; layout shares the Battle V3 shell (battle.css). */
export function Race({ snapshot: s, userId, now, busy, online, connection = 'live', command, forfeit, resync, chat }: Props) {
  const match = s.match!, board = s.board!
  const [selected, setSelected] = useState(() => match.clues.indexOf(0))
  const [pencil, setPencil] = useState(false)
  const [tools, setTools] = useState(false)
  // Phones (M/05): rival strip above your board, 2-row pad with a tools key; no board switch.
  const phone = useMediaQuery(PHONE)
  const [notes, setNotes] = useState<number[][]>(() => Array.from({ length: 81 }, () => []))
  const me = s.players.find((p) => p.user_id === userId)!, rival = s.players.find((p) => p.user_id !== userId)!
  const own = s.progress.find((p) => p.user_id === userId)!, other = s.progress.find((p) => p.user_id !== userId)!
  const countdown = Math.max(0, Math.ceil((Date.parse(match.started_at) - now) / 1000))
  const remainingMs = Math.max(0, Date.parse(match.ends_at) - now)
  // Legacy: Race only renders without a Battle series today, but effects stay supported if one is present.
  const effects = useMemo(() => (s.battle?.effects ?? []).filter((e) => e.target_id === userId && !e.consumed_at && Date.parse(e.expires_at) > now), [s.battle?.effects, userId, now])
  const frozen = effects.some((e) => e.skill === 'freeze'), fog = effects.find((e) => e.skill === 'fog'), scramble = effects.find((e) => e.skill === 'scramble')
  const fogRegion = fog?.region
  const hiddenCells = useMemo(() => new Set(fogRegion != null ? unitCells('box', fogRegion) : []), [fogRegion])
  const wrongCells = useFeedback((state) => state.pulses.filter((p) => p.matchId === match.id && p.kind === 'wrong' && p.cell != null).map((p) => p.cell!).join(','))
  const invalid = useMemo(() => new Set(wrongCells ? wrongCells.split(',').map(Number) : []), [wrongCells])
  const disabled = busy || !online || countdown > 0 || remainingMs <= 0 || frozen
  const myPercent = progressPercent(own.correct_cells, match.clues), rivalPercent = progressPercent(other.correct_cells, match.clues)
  const place = useCallback((digit: number) => {
    if (disabled || match.clues[selected]) return
    if (pencil && digit > 0 && !board.entries[selected]) {
      setNotes((current) => current.map((values, index) => index === selected ? values.includes(digit) ? values.filter((n) => n !== digit) : [...values, digit].sort() : values)); return
    }
    setNotes((current) => current.map((values, index) => index === selected ? [] : values))
    void command('move', { match_id: match.id, version: board.version, cell: selected, digit })
  }, [disabled, match, selected, pencil, board, command])
  const select = useCallback((cell: number) => { setSelected((old) => { if (old !== cell) audioManager.play('select'); return cell }) }, [])
  const toggleNotes = useCallback(() => setPencil((value) => !value), [])
  const offlineFor = now - Date.parse(rival.last_seen)
  const immune = Date.parse(s.battle?.players.find((p) => p.user_id === userId)?.freeze_immunity_until ?? '') > now && !frozen
  // Presentation-only counts from data the client already has (clues + your confirmed board + rival's confirmed count).
  const clueCount = match.clues.filter(Boolean).length
  const myFilled = clueCount + own.correct_cells, rivalFilled = clueCount + other.correct_cells
  const { rows, boxes, left } = useMemo(() => {
    const filled = (i: number) => !!(match.clues[i] || board.entries[i])
    const done = (kind: 'row' | 'box') => Array.from({ length: 9 }, (_, n) => unitCells(kind, n).every(filled)).filter(Boolean).length
    const left: Record<number, number> = {}
    for (let d = 1; d <= 9; d++) left[d] = 9 - Array.from({ length: 81 }, (_, i) => match.clues[i] || board.entries[i]).filter((n) => n === d).length
    return { rows: done('row'), boxes: done('box'), left }
  }, [match.clues, board.entries])
  const rivalOffline = offlineFor > 15000
  const status = frozen ? 'FROZEN' : scramble ? 'SCRAMBLED KEYPAD · KEYBOARD DIGITS UNCHANGED' : `ROWS ${rows}/9 · BOXES ${boxes}/9 · ${plural(own.mistakes, 'MISTAKE')}`
  return <div className={`battle-arena-v3 bv3 race-v3${rivalOffline ? ' rival-offline' : ''}`}>
    <header className="bv3-hud">
      <div className="hud-side hud-you">
        <div className="hud-id"><Avatar name={me.username} url={me.avatar_url} size={48} /><div><b>{me.username.toUpperCase()}</b><small>YOU</small></div><strong className="hud-pct">{myPercent}%</strong></div>
        <span className="cells-bar" role="progressbar" aria-label="Your progress" aria-valuenow={myPercent} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${myPercent}%` }} /></span>
      </div>
      <div className="hud-notch"><MatchTimer snapshot={s} now={now} userId={userId} /></div>
      <div className="hud-side hud-rival">
        <div className="hud-id"><strong className="hud-pct">{rivalPercent}%</strong><div><b>{rival.username.toUpperCase()}</b><small>{rivalOffline ? 'OFFLINE' : 'LIVE'}</small></div><Avatar name={rival.username} url={rival.avatar_url} tone="red" size={48} /></div>
        <span className="cells-bar" role="progressbar" aria-label="Opponent progress" aria-valuenow={rivalPercent} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${rivalPercent}%` }} /></span>
      </div>
    </header>
    {connection === 'offline' && <div className="bv3-alert" role="status"><b>RECONNECTING · CLOCK CONTINUES</b><span>ENTRIES RESUME WHEN YOU’RE BACK ONLINE</span></div>}
    {rivalOffline && <div className="bv3-alert" role="status"><b>{rival.username.toUpperCase()} DISCONNECTED</b><span>CLOCK STILL RUNNING · {Math.max(0, Math.ceil((DISCONNECT_GRACE_MS - offlineFor) / 1000))}s GRACE LEFT · THE SERVER DECIDES THE RESULT</span></div>}
    <div className="battle-board-arena"><AttackFlights matchId={match.id} />
      <section className="battle-board-panel local-battle-panel" aria-label="Your race board">
        <div className="battle-grid-container"><div className="battle-grid-stack"><SudokuGrid clues={match.clues} values={board.entries} notes={notes} selected={selected} pencil={pencil} invalid={invalid} hiddenCells={hiddenCells} disabled={disabled} describedBy="race-board-help" onSelect={select} onPlace={place} onToggleNotes={toggleNotes} /><ScreenEffects effects={effects} now={now} matchId={match.id} />{countdown > 0 && <div className="race-countdown" role="status"><span className="mono-label yellow">CLASSIC RACE · GET READY</span><strong>{countdown}</strong><span className="countdown-names"><b className="blue">{me.username.toUpperCase()}</b> VS <b className="red">{rival.username.toUpperCase()}</b></span></div>}</div></div>
        <div className="board-label"><span className="mono-label blue">YOUR GRID</span><span role="status">{status}</span>{effects.map((e) => <span className={`badge skill-${e.skill}`} key={e.id}>{e.skill.toUpperCase()} · {Math.max(0, (Date.parse(e.expires_at) - now) / 1000).toFixed(1)}s</span>)}{immune && <span className="badge purple">FREEZE IMMUNITY</span>}</div>
        <p id="race-board-help" className="sr-only">1–9 to enter · arrows to move · N for notes · Delete to erase. Entries count after server confirmation.</p>
      </section>
      <section className="battle-center race-meter" aria-label="Race progress">{phone && <div className="strip-chat">{chat}</div>}
        <span className="mono-label yellow">RACE TO 81</span>
        <div className="race-bars">
          <div className="race-bar blue"><strong>{myFilled}</strong><span className="race-bar-track" aria-hidden="true"><i style={{ height: `${myFilled / 81 * 100}%` }} /></span><small>YOU</small></div>
          <div className="race-bar red"><strong>{rivalFilled}</strong><span className="race-bar-track" aria-hidden="true"><i style={{ height: `${rivalFilled / 81 * 100}%` }} /></span><small>{rival.username.slice(0, 2).toUpperCase()}</small></div>
        </div>
        <b className="race-to-go">{plural(81 - myFilled, 'CELL')} TO GO</b>
        <p>No attacks, no energy. Fastest clean fill wins.</p>
      </section>
      <section className="battle-board-panel rival-battle-panel" aria-label="Opponent race board">
        <div className="rival-head"><span className="mono-label red">THEIR GRID{phone ? '' : ` · ${rivalOffline ? 'OFFLINE' : 'LIVE'}`}</span>{phone && <span className="strip-sub">{rivalOffline ? 'OFFLINE' : 'LIVE'} · {rivalPercent}% FILLED</span>}</div>
        <div className="battle-grid-container"><div className="battle-grid-stack"><div className="opponent-board race-rival-board" aria-label="Opponent puzzle preview. Their entered numbers remain hidden.">{match.clues.map((digit, index) => <span key={index} className={`${index % 9 === 2 || index % 9 === 5 ? 'box-right' : ''} ${Math.floor(index / 9) === 2 || Math.floor(index / 9) === 5 ? 'box-bottom' : ''}`}>{digit || ''}</span>)}</div></div></div>
        <div className="rival-status">
          <div><strong>{other.correct_cells}</strong><span>CORRECT</span></div>
          <div><strong>{other.mistakes}</strong><span>MISTAKES</span></div>
          <div><strong>{rivalPercent}%</strong><span>FILLED</span></div>
          <small>{s.battle ? `RIVAL ENERGY · ${s.battle.players.find((p) => p.user_id !== userId)?.energy} / 5` : 'THEIR ANSWERS STAY HIDDEN · CONFIRMED PROGRESS ONLY'}</small>
        </div>
      </section>
    </div>
    <footer className="bv3-dock">
      <div className="input-dock"><span className="mono-label">INPUT · 1–9 KEYS</span><div className="input-row"><div className="battle-local-controls"><NumberPad digits={validKeypad(scramble?.keypad)} disabled={disabled} place={place} remaining={left} />{phone && <ToolsKey pencil={pencil} onOpen={() => setTools(true)} />}</div><span className="dock-sep" aria-hidden="true" /><div className="battle-utilities"><button disabled={disabled} onClick={() => place(0)}><Eraser size={18} /> ERASE</button><button disabled={disabled} aria-pressed={pencil} onClick={toggleNotes} className={pencil ? 'is-on' : ''}><Pencil size={18} /> NOTES</button></div></div></div>
      {s.battle ? <BattleHud snapshot={s} userId={userId} now={now} disabled={busy || !online || countdown > 0 || remainingMs <= 0} cast={(skill) => void command('cast', { match_id: match.id, skill, battle_version: s.battle!.players.find((p) => p.user_id === userId)!.version })} />
        : <aside className="race-rules-card"><span className="mono-label blue">CLASSIC RACE</span><b>Same grid rules, one round.</b><p>No attacks or energy. A wrong number is rejected and adds a mistake. First to fill the grid wins.</p></aside>}
      {!phone && <div className="dock-utils"><span className={`battle-connection ${online ? 'green' : 'yellow'}`} role="status">{connection === 'live' ? 'LIVE' : online ? 'SYNCING' : 'OFFLINE'}</span>{chat}<Link to="/" className="square-button" aria-label="SUDUEL home"><Home size={16} /></Link>{resync && <button className="square-button" onClick={resync} aria-label="Resync boards"><RefreshCw size={16} /></button>}<button className="square-button dock-leave" onClick={forfeit} disabled={busy} aria-label="FORFEIT MATCH"><LogOut size={16} /></button></div>}
    </footer>
    {phone && tools && <ToolsSheet onClose={() => setTools(false)} disabled={disabled} pencil={pencil} erase={() => place(0)} toggleNotes={toggleNotes} resync={resync} forfeit={forfeit} forfeitLabel="FORFEIT MATCH" busy={busy} />}
    <div className="battle-notification-line"><BattleAnnouncements matchId={match.id} battle={!!s.battle} /></div>
  </div>
}
