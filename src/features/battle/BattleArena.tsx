import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Eraser, Home, Pencil, Settings, LogOut, RefreshCw } from 'lucide-react'
import { Avatar } from '../../components/Avatar'
import { EffectBadge } from '../../components/ui/Attack'
import { SudokuGrid } from '../sudoku/SudokuGrid'
import { progressPercent, type RoomSnapshot, type BattleBoard } from '../multiplayer/types'
import { BattleHud, EnergyStack } from './BattleHud'
import { MatchTimer } from './MatchTimer'
import { NumberPad } from './NumberPad'
import { OpponentBoard } from './OpponentBoard'
import { MistakePressure } from './MistakePressure'
import { BattleFeed } from './BattleFeed'
import { AttackFlights, BattleAnnouncements, PressureTransfers, ScreenEffects } from './ScreenEffects'
import { useFeedback } from './feedback'
import { fogCells, validKeypad, NORMAL_KEYPAD, displayDigit, canonicalDigit, DISCONNECT_GRACE_MS, type Skill } from './rules'
import { audioManager } from '../audio/manager'
import { RowCelebration } from './RowCelebration'
import { FreezeAtmosphere } from './FreezeAtmosphere'
import { PHONE, useMediaQuery } from '../../lib/useMediaQuery'
import { PadExtras, ToolsSheet } from './MobileTools'
import '../../styles/v3/battle.css'

interface Props { snapshot: RoomSnapshot; userId: string; now: number; busy: boolean; online: boolean; connection: string; command: (name: string, payload?: Record<string,string|number|boolean>) => Promise<void>; forfeit: () => void; menu: () => void; resync?: () => void; chat?: ReactNode }
export function BattleArena({ snapshot: s, userId, now, busy, online, connection, command, forfeit, menu, resync, chat }: Props) {
  const match = s.match!, board = s.board!, battle = s.battle!
  const me = s.players.find((p) => p.user_id === userId)!, rival = s.players.find((p) => p.user_id !== userId)!
  const own = s.progress.find((p) => p.user_id === userId)!, other = s.progress.find((p) => p.user_id !== userId)!
  const state = battle.players.find((p) => p.user_id === userId)!, rivalState = battle.players.find((p) => p.user_id !== userId)!
  const [selected,setSelected] = useState(() => match.clues.indexOf(0)), [pencil,setPencil] = useState(false)
  const [notes,setNotes] = useState<number[][]>(() => Array.from({length:81},() => [])), [tools,setTools] = useState(false)
  // Phones (M/05): rival strip above your board, 2-row pad with a tools key; no board switch.
  const phone = useMediaQuery(PHONE)
  useEffect(() => { document.documentElement.dataset.battleArena='true'; return () => { delete document.documentElement.dataset.battleArena } }, [])
  const effects = useMemo(() => battle.effects.filter((e) => !e.consumed_at && Date.parse(e.expires_at)>now),[battle.effects,now])
  const localEffects = useMemo(() => effects.filter((e) => e.target_id===userId),[effects,userId])
  const remoteEffects = useMemo(() => effects.filter((e) => e.target_id===rival.user_id),[effects,rival.user_id])
  const fog = localEffects.find((e) => e.skill==='fog')
  const fogRegion = fog ? fog.region ?? null : undefined
  const hiddenCells = useMemo(() => new Set(fogCells(fogRegion)),[fogRegion])
  const scrambled = localEffects.find((e) => e.skill==='scramble')?.keypad
  const localMapping = useMemo(() => validKeypad(scrambled), [scrambled])
  const remoteScramble = remoteEffects.find((e) => e.skill==='scramble')?.keypad
  const remoteMapping = useMemo(() => validKeypad(remoteScramble), [remoteScramble])
  const shownClues = useMemo(() => match.clues.map((n) => displayDigit(n,localMapping)), [match.clues,localMapping])
  const shownEntries = useMemo(() => board.entries.map((n) => displayDigit(n,localMapping)), [board.entries,localMapping])
  const shownNotes = useMemo(() => notes.map((values) => values.map((n) => displayDigit(n,localMapping)).sort()), [notes,localMapping])
  const frozen = localEffects.some((e) => e.skill==='freeze'), recovering = Date.parse(state.input_recovery_until ?? '')>now
  const countdown = Math.max(0,Math.ceil((Date.parse(match.started_at)-now)/1000)), ended = now>=Date.parse(match.ends_at)
  const disabled = busy||!online||countdown>0||ended||frozen||recovering
  const wrongCells = useFeedback((store) => store.pulses.filter((p) => p.matchId===match.id&&p.kind==='wrong'&&p.cell!=null).map((p) => p.cell!).join(','))
  const invalid = useMemo(() => new Set(wrongCells ? wrongCells.split(',').map(Number) : []),[wrongCells])
  const rivalBoard = useMemo<BattleBoard>(() => battle.boards?.find((b) => b.user_id===rival.user_id) ?? {user_id:rival.user_id,clues:match.clues,entries:match.clues,version:0,redacted_cells:[]}, [battle.boards,rival.user_id,match.clues])
  const shownRival = useMemo(() => ({ ...rivalBoard, clues:rivalBoard.clues.map((n) => displayDigit(n,remoteMapping)), entries:rivalBoard.entries.map((n) => n===null ? null : displayDigit(n,remoteMapping)) }), [rivalBoard,remoteMapping])
  const latestMove = (s.events ?? []).filter((e) => e.match_id===match.id&&e.kind==='battle_move'&&e.payload.actor_id===rival.user_id&&now-Date.parse(e.created_at)<800).at(-1)
  const place = useCallback((visibleDigit: number) => {
    if(disabled||match.clues[selected])return
    const digit = canonicalDigit(visibleDigit,localMapping)
    if(pencil&&digit>0&&!board.entries[selected]) { setNotes((current) => current.map((values,index) => index===selected ? values.includes(digit) ? values.filter((n) => n!==digit) : [...values,digit].sort() : values)); return }
    if(board.entries[selected]===digit)return
    setNotes((current) => current.map((values,index) => index===selected ? [] : values))
    void command('move',{match_id:match.id,version:board.version,cell:selected,digit})
  },[disabled,match,board,selected,pencil,command,localMapping])
  const select = useCallback((cell: number) => { if(cell!==selected)audioManager.play('select'); setSelected(cell) },[selected])
  const toggle = useCallback(() => setPencil((value) => !value),[])
  const ownPercent = progressPercent(own.correct_cells,match.clues), rivalPercent = progressPercent(other.correct_cells,rivalBoard.clues)
  const rivalOffline = now-Date.parse(rival.last_seen)>15000
  const graceLeft = Math.max(0, Math.ceil((DISCONNECT_GRACE_MS - (now - Date.parse(rival.last_seen))) / 1000))
  // Digits left per displayed digit on your board (presentation only; follows Scramble's display mapping).
  const remaining = useMemo(() => { const left: Record<number, number> = {}; for (let d = 1; d <= 9; d++) left[d] = 9 - shownEntries.filter((n) => n === d).length; return left }, [shownEntries])
  const inputStatus = recovering ? 'RECOVERING · 0.5s' : frozen ? 'FROZEN' : scrambled ? 'BOARD DIGITS SHUFFLED' : Date.parse(state.freeze_immunity_until ?? '') > now ? 'FREEZE IMMUNITY' : '1–9 · N NOTES · DEL ERASE'
  return <div className={`battle-arena-v3 bv3${rivalOffline ? ' rival-offline' : ''}`}>
    <FreezeAtmosphere active={frozen}/>
    <header className="bv3-hud">
      <div className="hud-side hud-you">
        <div className="hud-id"><Avatar name={me.username} url={me.avatar_url} size={48}/><div><b>{me.username.toUpperCase()}</b><small>YOU</small></div><strong className="hud-pct">{ownPercent}%</strong></div>
        <span className="cells-bar" aria-hidden="true"><i style={{ width: `${ownPercent}%` }}/></span>
      </div>
      <div className="hud-notch"><MatchTimer snapshot={s} now={now} userId={userId}/></div>
      <div className="hud-side hud-rival">
        <div className="hud-id"><strong className="hud-pct">{rivalPercent}%</strong><div><b>{rival.username.toUpperCase()}</b><small>{rivalOffline ? 'OFFLINE' : 'LIVE'}</small></div><Avatar name={rival.username} url={rival.avatar_url} tone="red" size={48}/></div>
        <span className="cells-bar" aria-hidden="true"><i style={{ width: `${rivalPercent}%` }}/></span>
      </div>
    </header>
    {rivalOffline && <div className="bv3-alert" role="status"><b>{rival.username.toUpperCase()} DISCONNECTED</b><span>CLOCK STILL RUNNING · {graceLeft}s GRACE LEFT</span></div>}
    <div className="battle-board-arena"><AttackFlights matchId={match.id}/><PressureTransfers matchId={match.id} userId={userId}/>
      <section className="battle-board-panel local-battle-panel" aria-label="Your battle board">
        <div className="battle-grid-container"><div className="battle-grid-stack"><SudokuGrid clues={shownClues} values={shownEntries} notes={shownNotes} selected={selected} pencil={pencil} invalid={invalid} hiddenCells={hiddenCells} disabled={disabled} describedBy="battle-input-status" onSelect={select} onPlace={place} onToggleNotes={toggle}/><ScreenEffects effects={localEffects} now={now} matchId={match.id} playerId={userId}/><RowCelebration matchId={match.id} playerId={userId}/>{countdown>0&&<div className="race-countdown" role="status"><span className="mono-label yellow">ROUND {match.round_number} · GET READY</span><strong>{countdown}</strong><span className="countdown-names"><b className="blue">{me.username.toUpperCase()}</b> VS <b className="red">{rival.username.toUpperCase()}</b></span></div>}</div></div>
        <div className="board-label"><span className="mono-label blue">YOUR GRID</span><span id="battle-input-status" role="status">{inputStatus}</span></div>
      </section>
      <section className="battle-center" aria-label="Energy and match feed">{phone && <div className="strip-chat">{chat}</div>}
        <EnergyStack snapshot={s} userId={userId}/>
        <MistakePressure snapshot={s} playerId={userId} label="Your"/>
        <BattleFeed snapshot={s} userId={userId}/>
      </section>
      <section className="battle-board-panel rival-battle-panel" aria-label="Opponent battle board">
        <div className="rival-head"><span className="mono-label red">THEIR GRID{phone ? '' : ' · LIVE'}</span>{phone && <span className="strip-sub">{rivalOffline ? 'OFFLINE' : 'LIVE'} · {rivalPercent}% FILLED</span>}<span className="rival-effects">{remoteEffects.map((e) => <EffectBadge key={e.id} skill={e.skill as Skill} label={`${e.skill} · ${Math.max(0,(Date.parse(e.expires_at)-now)/1000).toFixed(0)}s`}/>)}</span></div>
        <div className="battle-grid-container"><div className="battle-grid-stack"><OpponentBoard board={shownRival} changedCell={typeof latestMove?.payload.cell==='number'?latestMove.payload.cell:undefined}/><ScreenEffects effects={remoteEffects} now={now} matchId={match.id} playerId={rival.user_id} audible={false}/><RowCelebration matchId={match.id} playerId={rival.user_id} rival/></div></div>
        <div className="rival-status">
          <div><strong role="meter" aria-valuemin={0} aria-valuemax={battle.series.rules.maxEnergy} aria-valuenow={rivalState.energy} aria-label="Rival energy">{rivalState.energy} / {battle.series.rules.maxEnergy}</strong><span>ENERGY</span></div>
          <div><strong>{rivalState.genuine_mistakes}</strong><span>MISTAKES</span></div>
          <div><strong>{rivalPercent}%</strong><span>FILLED</span></div>
          <small>{rivalOffline ? 'CONNECTION INTERRUPTED · GRACE PERIOD' : battle.series.rules.puzzleAssignment?.startsWith('independent-') ? 'INDEPENDENT PUZZLES · SAME DIFFICULTY' : 'LEGACY SHARED PUZZLE'}</small>
        </div>
        <MistakePressure snapshot={s} playerId={rival.user_id} label="Rival"/>
      </section>
    </div>
    <footer className="bv3-dock">
      <div className="input-dock"><span className="mono-label">INPUT · 1–9 KEYS</span><div className="input-row"><div className="battle-local-controls"><NumberPad digits={NORMAL_KEYPAD} disabled={disabled} place={place} remaining={remaining}/>{phone && <PadExtras disabled={disabled} pencil={pencil} erase={() => place(0)} toggleNotes={toggle} openTools={() => setTools(true)}/>}</div><span className="dock-sep" aria-hidden="true"/><div className="battle-utilities"><button disabled={disabled} onClick={() => place(0)}><Eraser size={18}/> ERASE</button><button disabled={disabled} aria-pressed={pencil} onClick={toggle} className={pencil ? 'is-on' : ''}><Pencil size={18}/> NOTES</button></div></div></div>
      <BattleHud snapshot={s} userId={userId} now={now} disabled={busy||!online||countdown>0||ended} cast={(skill) => void command('cast',{match_id:match.id,skill,battle_version:state.version})}/>
      {!phone && <div className="dock-utils"><span className={`battle-connection ${online?'green':'yellow'}`} role="status">{connection==='live'?'LIVE':online?'SYNCING':'OFFLINE'}</span>{!phone && chat}<Link to="/" className="square-button" aria-label="SUDUEL home"><Home size={16}/></Link>{resync&&<button className="square-button" onClick={resync} aria-label="Resync boards"><RefreshCw size={16}/></button>}<button className="square-button" onClick={menu} aria-label="Match menu"><Settings size={18}/></button><button className="square-button dock-leave" onClick={forfeit} disabled={busy} aria-label="Leave Battle series"><LogOut size={16}/></button></div>}
    </footer>
    {phone && tools && <ToolsSheet onClose={() => setTools(false)} menu={menu} resync={resync} forfeit={forfeit} forfeitLabel="Leave Battle series" busy={busy}/>}
    <div className="battle-notification-line"><BattleAnnouncements matchId={match.id}/><span className="compact-arena-notice">COMPACT VIEW · SCROLL THE BOARD PANEL IF NEEDED</span></div>
  </div>
}
