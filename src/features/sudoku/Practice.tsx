import { useEffect, useRef, useState } from 'react'
import { Eraser, Home, Lightbulb, Pause, Pencil, Undo2 } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { Link } from 'react-router'
import { PHONE, useMediaQuery } from '../../lib/useMediaQuery'
import { PadExtras } from '../battle/MobileTools'
import { Alert } from '../../components/ui/Feedback'
import { Board } from './Board'
import { DIGITS, type Difficulty } from './engine'
import { elapsedMs, formatTime } from './game'
import { usePractice } from './store'
import '../../styles/v3/practice.css'

// Matches the puzzle engine (easy / medium / hard). The design's "Expert" tab has no engine support.
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']

function Timer({ placeholder }: { placeholder: boolean }) {
  const accumulated = usePractice((s) => s.accumulated)
  const startedAt = usePractice((s) => s.startedAt)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (startedAt === null) return
    const id = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [startedAt])
  return <span className="practice-time" role="timer" aria-label="Elapsed time">{placeholder ? '--:--' : formatTime(elapsedMs(accumulated, startedAt, Math.max(now, startedAt ?? 0)))}</span>
}

function EmptyGrid({ title, detail, tone }: { title: string; detail: string; tone?: 'red' }) {
  return <div className="practice-empty-grid" role="status">
    <div className="sudoku-board preview-board" aria-hidden="true">{Array.from({ length: 9 }, (_, r) => <div className="sudoku-row" key={r}>{Array.from({ length: 9 }, (_, c) => <span key={c} className={`sudoku-cell${c === 2 || c === 5 ? ' box-right' : ''}${r === 2 || r === 5 ? ' box-bottom' : ''}`} />)}</div>)}</div>
    <div className={`practice-empty-copy${tone ? ` ${tone}` : ''}`}><strong>{title}</strong><span>{detail}</span></div>
  </div>
}

export default function Practice() {
  const s = usePractice()
  const [difficulty, setDifficulty] = useState<Difficulty>(s.game?.puzzle.difficulty ?? 'easy')
  const [confirm, setConfirm] = useState<'new' | 'restart' | null>(null)
  const [dismissedResult, setDismissedResult] = useState(false)
  // Phones share the 6-column pad with Battle and Race; ≡ opens the Practice tools sheet.
  const phone = useMediaQuery(PHONE)
  const [tools, setTools] = useState(false)
  const tabs = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const state = usePractice.getState()
    state.setActive(true)
    if (!state.game && !state.loading) state.newPuzzle('easy')
    const onVisibility = () => { if (document.hidden) usePractice.getState().pause() }
    document.addEventListener('visibilitychange', onVisibility)
    return () => { document.removeEventListener('visibilitychange', onVisibility); usePractice.getState().setActive(false) }
  }, [])
  const game = s.game
  const current = game?.puzzle.difficulty ?? difficulty
  function newGame(level = difficulty) { setDismissedResult(false); setDifficulty(level); s.newPuzzle(level); setConfirm(null) }
  function chooseDifficulty(level: Difficulty) {
    setDifficulty(level)
    if (game && !game.completed && !s.loading) setConfirm('new')
    else newGame(level)
  }
  function closeConfirm() { setConfirm(null); setDifficulty(current) }
  const total = game?.puzzle.clues.filter((n) => n === 0).length ?? 0
  const solved = game?.values.filter((n, i) => !game.puzzle.clues[i] && n === game.puzzle.solution[i]).length ?? 0
  const bestOf = (assisted: boolean) => s.records.filter((r) => r.difficulty === current && (assisted ? r.hints > 0 : r.hints === 0)).reduce<number | null>((min, r) => min === null || r.elapsed < min ? r.elapsed : min, null)
  const best = bestOf(false), assistedBest = bestOf(true)
  // The run that just finished is records[0]. A clean run that beats every earlier clean run of the same difficulty is a new best.
  const latest = game?.completed ? s.records[0] : undefined
  const earlierClean = latest && latest.hints === 0 ? s.records.slice(1).filter((r) => r.difficulty === latest.difficulty && r.hints === 0) : []
  const was = earlierClean.length ? Math.min(...earlierClean.map((r) => r.elapsed)) : null
  const newBest = latest && latest.hints === 0 && (was === null || latest.elapsed < was) ? { was } : null
  const paused = !!game && !game.completed && s.startedAt === null
  const ready = !!game && !s.loading
  const controlsOff = !ready || paused || !!game?.completed
  const remaining = (digit: number) => game ? Math.max(0, 9 - game.values.filter((n) => n === digit).length) : 0
  const wrongHere = !!game && game.values[s.selected] > 0 && !game.puzzle.clues[s.selected] && game.values[s.selected] !== game.puzzle.solution[s.selected]

  return <div className={`practice-v3${paused ? ' is-paused' : ''}`}>
    <section className="practice-board-col" aria-label="Practice game" aria-busy={s.loading}>
      <div className="board-stage">
        {ready ? <div className="board-interaction" inert={paused}><Board /></div>
          : s.error ? <EmptyGrid title="GRID UNAVAILABLE" detail="PUZZLE GENERATION FAILED" tone="red" />
            : <EmptyGrid title="LOADING PRACTICE…" detail="SHUFFLING 81 CELLS" />}
        {paused && ready && <div className="pause-overlay"><div className="pause-card"><Pause size={28} aria-hidden="true" /><h2>TAKE A BREATHER.</h2><p>The board is hidden while paused.<br />Your time stops at {formatTime(s.accumulated)}.</p><button className="button button-gold" onClick={s.resume}>RESUME</button></div></div>}
      </div>
      <p id="board-help" className="board-help">Click a cell, then type 1–9 · N toggles notes · Ctrl/⌘ Z undoes</p>
      <p className="move-feedback" role="status">{wrongHere ? 'This number is incorrect. Erase it or try another.' : s.pencil ? 'Pencil notes are on. Enter a number to add or remove a note.' : ''}</p>
    </section>

    <section className="practice-panel" aria-label="Practice controls">
      <header className="practice-head">
        <div><span className="mono-label green">SOLO · NO ACCOUNT NEEDED</span><h1>PRACTICE</h1></div>
        <div className="practice-clock"><span className="mono-label">{paused ? 'PAUSED' : 'TIME'}</span><Timer placeholder={!ready} /></div>
      </header>

      <div className="difficulty-tabs" role="radiogroup" aria-label="Puzzle difficulty" ref={tabs}>
        {DIFFICULTIES.map((level) => <button key={level} type="button" role="radio" aria-checked={difficulty === level} className={difficulty === level ? 'is-on' : ''} disabled={s.loading} onClick={() => chooseDifficulty(level)}>{level.toUpperCase()}</button>)}
      </div>

      {s.loading && <div className="practice-status" role="status"><span className="loader-blocks" aria-hidden="true"><i /><i /><i /></span>LOADING PRACTICE · BUILDING A {difficulty.toUpperCase()} GRID</div>}
      {s.error && !s.loading && <><Alert>{s.error}</Alert><div className="practice-error-actions"><button className="button button-gold" onClick={() => newGame()}>RETRY</button><button className="button button-outline" onClick={() => tabs.current?.querySelector<HTMLButtonElement>('[aria-checked=true]')?.focus()}>CHANGE DIFFICULTY</button></div></>}

      {ready && <>
        <div className="mini-stats">
          <div className="stat"><span>MISTAKES</span><strong className={game.mistakes ? 'red' : ''}>{game.mistakes}</strong></div>
          <div className="stat"><span>HINTS USED</span><strong className={game.hints ? 'yellow' : ''}>{game.hints}</strong></div>
          <div className="stat"><span>CELLS LEFT</span><strong role="img" aria-label={`${total - solved} cells left of ${total}`}>{total - solved}</strong></div>
          {/* M/04: phones show BEST in place of cells left (the best panel is hidden there). */}
          <div className="stat stat-best"><span>BEST</span><strong className="green">{best === null ? '—' : formatTime(best)}</strong></div>
        </div>
        <div className="best-panel">
          <div><span className="mono-label green">PERSONAL BEST · {current.toUpperCase()}</span><strong>{best === null ? '—' : formatTime(best)}</strong><small>{best === null ? 'Set your first clean run' : 'Clean run, no hints'}</small></div>
          <div><span className="mono-label">ASSISTED BEST · {current.toUpperCase()}</span><strong>{assistedBest === null ? '—' : formatTime(assistedBest)}</strong><small>Hints used</small></div>
          <span className="best-count">{s.records.length} {s.records.length === 1 ? 'PUZZLE' : 'PUZZLES'} COMPLETED · THIS BROWSER</span>
        </div>
        <div className="practice-tools">
          <button aria-pressed={s.pencil} className={s.pencil ? 'is-on' : ''} onClick={() => usePractice.getState().toggleNotes()} disabled={controlsOff}><Pencil size={18} aria-hidden="true" /><span>Notes · N</span></button>
          <button onClick={() => usePractice.getState().place(0)} disabled={controlsOff}><Eraser size={18} aria-hidden="true" /><span>Erase</span></button>
          <button onClick={() => usePractice.getState().undo()} disabled={controlsOff || game.history.length === 0}><Undo2 size={18} aria-hidden="true" /><span>Undo</span></button>
          <button onClick={s.hint} disabled={controlsOff}><Lightbulb size={18} aria-hidden="true" /><span>Get a hint</span></button>
        </div>
        <div className="number-pad practice-pad" role="group" aria-label="Number controls">{DIGITS.map((digit) => {
          const left = remaining(digit)
          return <button key={digit} className={left ? '' : 'is-done'} onClick={() => usePractice.getState().place(digit)} disabled={controlsOff} aria-label={`${digit}, ${left ? `${left} left` : 'done'}`}><span>{digit}</span><small>{left ? `${left} LEFT` : 'DONE'}</small></button>
        })}{phone && <PadExtras disabled={controlsOff} pencil={s.pencil} erase={() => usePractice.getState().place(0)} toggleNotes={() => usePractice.getState().toggleNotes()} openTools={() => setTools(true)} toolsLabel="Tools: pause, undo, hint, new puzzle, restart and home" />}</div>
      </>}

      <div className="practice-actions">
        <button className="button button-outline" onClick={() => game && !game.completed ? setConfirm('new') : newGame()} disabled={s.loading}>NEW PUZZLE</button>
        <button className="button button-outline" onClick={() => setConfirm('restart')} disabled={!ready || game.completed}>RESTART</button>
        <button className={`button ${paused ? 'button-gold' : 'button-outline'}`} onClick={paused ? s.resume : s.pause} disabled={!ready || game.completed} aria-label={paused ? 'Resume game' : 'Pause game'}>{paused ? 'RESUME' : 'PAUSE'}</button>
      </div>
      {phone && tools && <Modal title="TOOLS" onClose={() => setTools(false)}>
        <div className="tools-grid">
          <button type="button" className={`tools-btn${paused ? ' is-on' : ''}`} disabled={!ready || !!game?.completed} onClick={() => { setTools(false); if (paused) s.resume(); else s.pause() }} aria-label={paused ? 'Resume game' : 'Pause game'}><Pause size={20} /> {paused ? 'RESUME' : 'PAUSE'}</button>
          <button type="button" className="tools-btn" disabled={controlsOff || !game || game.history.length === 0} onClick={() => { setTools(false); usePractice.getState().undo() }}><Undo2 size={20} /> UNDO</button>
          <button type="button" className="tools-btn" disabled={controlsOff} onClick={() => { setTools(false); s.hint() }} aria-label="Get a hint"><Lightbulb size={20} /> GET A HINT</button>
          <button type="button" className="tools-btn" disabled={s.loading} onClick={() => { setTools(false); if (game && !game.completed) setConfirm('new'); else newGame() }}>NEW PUZZLE</button>
          <button type="button" className="tools-btn" disabled={!ready || !!game?.completed} onClick={() => { setTools(false); setConfirm('restart') }}>RESTART</button>
          <Link to="/" className="tools-btn" aria-label="SUDUEL home"><Home size={20} /> HOME</Link>
        </div>
      </Modal>}
      {s.storageWarning && <Alert tone="notice">Browser storage is unavailable. This session’s results will not persist.</Alert>}
    </section>

    {confirm && <Modal title={confirm === 'new' ? 'A FRESH CHALLENGE?' : 'START OVER?'} tone={confirm === 'new' ? 'green' : 'gold'} onClose={closeConfirm}><p>{confirm === 'new' ? `Load a brand-new ${difficulty} grid. Your current progress on this one will be lost.` : 'Clears every number you placed and resets the timer. Same puzzle, clean slate.'}</p>{confirm === 'new' && game && <p className="modal-run"><span className="mono-label">CURRENT RUN</span><b>{formatTime(s.accumulated)} · {total - solved} {total - solved === 1 ? 'cell' : 'cells'} left</b></p>}<div className="modal-actions"><button className="button button-outline" onClick={closeConfirm}>{confirm === 'new' ? 'KEEP THIS ONE' : 'CANCEL'}</button><button className="button button-gold" onClick={() => { if (confirm === 'new') newGame(); else { s.restart(); setConfirm(null) } }}>{confirm === 'new' ? 'NEW PUZZLE' : 'RESTART'}</button></div></Modal>}
    {game?.completed && !dismissedResult && <Modal title={`PRACTICE · ${game.puzzle.difficulty.toUpperCase()}`} tone="green" onClose={() => setDismissedResult(true)}><div className="grid-complete"><strong className="big-title">GRID COMPLETE.</strong><span>Well played.</span></div><div className="result-stats"><div><span>TIME</span><strong>{formatTime(s.accumulated)}</strong></div><div><span>MISTAKES</span><strong className={game.mistakes ? 'red' : ''}>{game.mistakes}</strong></div><div><span>HINTS</span><strong className={game.hints ? 'yellow' : ''}>{game.hints}</strong></div></div>{newBest && <p className="pb-banner"><b>NEW PERSONAL BEST</b><span>{game.puzzle.difficulty.charAt(0).toUpperCase() + game.puzzle.difficulty.slice(1)} · clean run{newBest.was !== null ? ` · was ${formatTime(newBest.was)}` : ''}</span></p>}<p className="result-note">{game.hints ? 'Runs with a hint count toward your assisted best instead.' : 'Your result is recorded in this browser.'}{game.hints ? ' Your result is recorded in this browser.' : ''}</p><div className="modal-actions"><button className="button button-outline" onClick={() => setDismissedResult(true)}>VIEW BOARD</button><button className="button button-gold" onClick={() => newGame()}>NEW PUZZLE</button></div></Modal>}
  </div>
}
