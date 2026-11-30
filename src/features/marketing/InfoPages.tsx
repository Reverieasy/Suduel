import { Link } from 'react-router'
import { AttackCardStatic } from '../../components/ui/Attack'
import { MistakeMeter } from '../../components/ui/Feedback'
import { DEFAULT_BATTLE_RULES, DEFAULT_PRESSURE_RULES, DISCONNECT_GRACE_MS, SKILLS, type Skill } from '../battle/rules'
import '../../styles/v3/info.css'

const rules = DEFAULT_BATTLE_RULES
const pressure = DEFAULT_PRESSURE_RULES
const s = (ms: number) => `${ms / 1000}`

// Every number on this page comes from rules.ts, so the rulebook can't drift from the game.
const ARSENAL: Record<Skill, string> = {
  fog: 'Hides their whole board.',
  freeze: `Locks their input. ${s(rules.freezeImmunityMs)}s immunity after.`,
  scramble: 'Scrambles their whole board.',
  shield: 'Blocks the next attack that lands in that window.',
}

export function HowToPlay() {
  return <div className="info-page how-to-play">
    <header className="info-head split"><div><span className="mono-label yellow">THE RULEBOOK</span><h1>HOW TO PLAY</h1></div><p>Read it in 60 seconds. Learn it in one match.</p></header>
    <ol className="rule-cards">
      <li className="rule-card tone-blue"><div className="rule-top"><span className="rule-n">1</span><span className="mono-label">RULE 1</span></div>
        <div className="rule-visual" aria-hidden="true"><span className="mini-3x3">{[5, 3, 0, 0, 7, 0, 6, 0, 0].map((d, i) => <i key={i} className={i === 4 ? 'hl' : ''}>{d || ''}</i>)}</span></div>
        <h2>NO REPEATS</h2><p>Every row, column and 3×3 box gets 1–9 exactly once. Same Sudoku you already know.</p></li>
      <li className="rule-card tone-yellow"><div className="rule-top"><span className="rule-n">2</span><span className="mono-label">RULE 2 · BATTLE</span></div>
        <div className="rule-visual" aria-hidden="true"><span className="energy-rows">{([['ROW', rules.rewards.row], ['COLUMN', rules.rewards.column], ['BOX', rules.rewards.box]] as const).map(([k, v]) => <span key={k}><b>{k}</b><span>{Array.from({ length: v }, (_, i) => <i key={i} />)}</span><em>+{v}</em></span>)}</span></div>
        <h2>COMPLETE TO CHARGE</h2><p>A finished row or column adds {rules.rewards.row} energy, a finished box adds {rules.rewards.box}. Each one pays once per round. Max {rules.maxEnergy}.</p></li>
      <li className="rule-card tone-red"><div className="rule-top"><span className="rule-n">3</span><span className="mono-label">RULE 3 · BATTLE</span></div>
        <div className="rule-visual stack" aria-hidden="true"><AttackCardStatic skill="fog" cost={rules.skills.fog.cost} detail={`Hides their board · ${s(rules.skills.fog.durationMs)}s`} /><AttackCardStatic skill="freeze" cost={rules.skills.freeze.cost} detail={`Locks input · ${s(rules.skills.freeze.durationMs)}s`} /></div>
        <h2>SPEND TO ATTACK</h2><p>Attacks land on their board instantly. There is a {s(rules.cooldownMs)}s shared cooldown between attacks, and {s(rules.freezeImmunityMs)}s of freeze immunity after a freeze ends.</p></li>
      <li className="rule-card tone-purple"><div className="rule-top"><span className="rule-n">4</span><span className="mono-label">RULE 4 · BY MODE</span></div>
        <div className="rule-visual" aria-hidden="true"><MistakeMeter level={2} threshold={pressure.threshold} note={`${pressure.threshold} MISTAKES = RIVAL +${pressure.energyPerBreak}`} /></div>
        <h2>MISTAKES COST YOU</h2><p><b>Battle:</b> a wrong number locks entry for {s(pressure.recoveryMs)}s and does not change the board. Every {pressure.threshold} mistakes gives your rival +{pressure.energyPerBreak} energy, up to {pressure.maxRewardsPerRound === 2 ? 'twice' : `${pressure.maxRewardsPerRound} times`} per round.</p><p><b>Classic Race:</b> a wrong number is rejected and counts as a mistake. No lock, no energy.</p></li>
    </ol>

    <section className="arsenal-table" aria-labelledby="arsenal-table-title">
      <header><h2 id="arsenal-table-title">ATTACK ARSENAL</h2><span className="mono-label">BATTLE MODE ONLY</span></header>
      <table><thead className="sr-only"><tr><th>Attack</th><th>Cost</th><th>Duration</th><th>Effect</th></tr></thead><tbody>{SKILLS.map((k) => <tr key={k} className={`attack-${k}`}>
        <th scope="row"><i aria-hidden="true" />{k.toUpperCase()}</th>
        <td><span className="cost-blocks" aria-hidden="true">{Array.from({ length: rules.skills[k].cost }, (_, i) => <i key={i} />)}</span><span className="cost-label">{rules.skills[k].cost} ENERGY</span></td>
        <td className="dur">{s(rules.skills[k].durationMs)}s</td>
        <td>{ARSENAL[k]}</td>
      </tr>)}</tbody></table>
    </section>

    <section className="keys-table" aria-labelledby="keys-title">
      <header><h2 id="keys-title">KEYBOARD</h2><span className="mono-label">DESKTOP · ANY MODE</span></header>
      <dl>{([['← ↑ → ↓', 'Move around the board'], ['1–9', 'Enter a number'], ['N', 'Notes on / off'], ['Backspace · Delete', 'Erase'], ['Q', 'Fog (Battle)'], ['W', 'Freeze (Battle)'], ['E', 'Scramble (Battle)'], ['R', 'Shield (Battle)'], ['Esc', 'Close a dialog or sheet']] as const).map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
      <p>Keys do nothing while you type in chat or a form, or while a dialog is open.</p>
    </section>

    <ul className="rule-notes">
      <li className="tone-blue"><h3>BATTLE</h3><p>Best of 3. A drawn round replays with a fresh grid.</p></li>
      <li className="tone-cyan"><h3>CLASSIC RACE</h3><p>One round. No attacks, no energy, no entry lock. Fastest fill wins.</p></li>
      <li className="tone-red"><h3>FORFEIT</h3><p>Leaving concedes the whole series, not just the round.</p></li>
      <li className="tone-yellow"><h3>DISCONNECTS</h3><p>Your rival gets {s(DISCONNECT_GRACE_MS)}s to come back. The clock keeps running.</p></li>
    </ul>

    <div className="info-cta"><Link to="/practice" className="button button-gold">PRACTICE SOLO</Link><Link to="/rooms/new" className="button button-outline">PLAY CLASSIC RACE</Link><p>First to fill all 81 cells takes the round.</p></div>
  </div>
}

// "Nine cells" grid. Copy only describes features that exist today.
const CELLS: { n: number; title: string; text: string; tone: string }[] = [
  { n: 1, title: 'LIVE RIVAL BOARD', text: 'Watch every number they place, in real time.', tone: 'blue' },
  { n: 2, title: 'ATTACK ARSENAL', text: 'Fog, Freeze, Scramble and Shield in Battle mode.', tone: 'red' },
  { n: 3, title: 'CLASSIC RACE', text: 'One round, no attacks. Pure speed.', tone: 'cyan' },
  { n: 4, title: 'PRACTICE', text: 'Solo, no account. Notes, hints, undo and personal bests.', tone: 'green' },
  { n: 0, title: '', text: '', tone: '' },
  { n: 6, title: 'PRIVATE MATCHES', text: 'Pick the mode, difficulty and time. Share a code.', tone: 'red' },
  { n: 7, title: 'RANKED', text: 'Matchmade duels that move you up the board.', tone: 'yellow' },
  { n: 8, title: 'LOCKER', text: 'Equip the board skins and titles you own.', tone: 'purple' },
  { n: 9, title: 'COMMUNITY', text: 'Post results and see what other players are up to.', tone: 'orange' },
]
// Roadmap reflects the app today; Seasons is the planned rank-system work.
const ROADMAP = [
  { n: '01', title: 'PRACTICE', text: 'Solo grids, personal bests.', state: 'LIVE' },
  { n: '02', title: 'CLASSIC RACE', text: 'Head-to-head speed runs.', state: 'LIVE' },
  { n: '03', title: 'BATTLE', text: 'Attacks, energy, best of 3.', state: 'LIVE' },
  { n: '04', title: 'RANKED', text: 'Matchmaking and leaderboard.', state: 'LIVE' },
  { n: '05', title: 'SEASONS', text: 'Season resets and rewards.', state: 'NEXT' },
]

export function Features() {
  return <div className="info-page features-page">
    <header className="info-head"><span className="mono-label yellow">WHAT YOU GET</span><h1>NINE CELLS OF<br />COMPETITIVE SUDOKU.</h1></header>
    <ul className="feature-cells">{CELLS.map((c) => c.n === 0
      ? <li key="vs" className="feature-vs" aria-hidden="true"><strong>VS</strong><span>BLUE · RED · YOU DECIDE</span></li>
      : <li key={c.n} className={`tone-${c.tone}`}><i aria-hidden="true" /><span className="cell-n" aria-hidden="true">{c.n}</span><h2>{c.title}</h2><p>{c.text}</p></li>)}</ul>
    <section className="roadmap" aria-labelledby="roadmap-title">
      <span className="mono-label yellow">ROADMAP</span><h2 id="roadmap-title">ROAD TO THE ARENA</h2>
      <ol>{ROADMAP.map((r) => <li key={r.n} className={r.state === 'LIVE' ? 'is-live' : 'is-next'}><span className="road-n">{r.n}</span><span className={`tag ${r.state === 'LIVE' ? 'tag-green' : 'tag-gold'}`}>{r.state}</span><h3>{r.title}</h3><p>{r.text}</p></li>)}</ol>
    </section>
    <div className="info-cta"><Link to="/play" className="button">PLAY NOW</Link><Link to="/practice" className="button button-outline">PRACTICE SOLO</Link></div>
  </div>
}

export function NotFound() {
  return <div className="info-page status-page">
    <div className="status-art art-404" aria-hidden="true">{['4', 'gap', '4', '', '0', '', '', '', ''].map((d, i) => <i key={i} className={d === 'gap' ? 'gap' : i === 0 ? 'blue' : i === 2 ? 'red' : i === 4 ? 'yellow' : ''}>{d === 'gap' ? '' : d}</i>)}</div>
    <div className="status-copy"><span className="mono-label yellow">ERROR 404</span><h1>THAT CELL<br />IS EMPTY.</h1><p>The page you’re looking for isn’t on this grid. It may have moved, or the link is wrong.</p><div className="info-cta"><Link to="/" className="button button-gold">BACK HOME</Link><Link to="/practice" className="button button-outline">PRACTICE SOLO</Link></div></div>
  </div>
}
