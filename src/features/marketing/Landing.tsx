import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Zap } from 'lucide-react'
import { MusicToggle } from '../audio/BackgroundMusic'
import { OnlineCount, OnlinePlayersLabel } from '../presence/OnlinePlayers'
import { useAuth } from '../auth/store'
import { loadLeaderboard, type LeaderboardEntry } from '../phase4/api'
import { DEFAULT_BATTLE_RULES, SKILLS, type Skill } from '../battle/rules'
import { MiniBoard } from '../../components/ui/BoardSkin'
import { CostBlocks } from '../../components/ui/Attack'
import { ATTACK_ICON } from '../../components/ui/kit'
import '../../styles/v3/landing.css'

const rules = DEFAULT_BATTLE_RULES
const seconds = (ms: number) => `${ms / 1000}`

// Feature cards are still used by the Features page until its own V3 pass (Phase 2, group 2).
const featureCards = [
  { symbol: 'VS', title: 'REAL-TIME RACES', description: 'Go head-to-head with a friend on the same Sudoku puzzle.', color: 'blue', phase: 'PRIVATE CLASSIC RACE' },
  { symbol: 'zap', title: 'SEND ATTACKS', description: 'Complete rows and boxes to charge tactical disruptions.', color: 'red', phase: 'BATTLE / PRIVATE 1V1' },
  { symbol: '2P', title: 'PLAY WITH FRIENDS', description: 'Create a private room and compete with someone you know.', color: 'yellow', phase: 'VERIFIED ACCOUNTS · PRIVATE ROOMS' },
]
export function FeatureCards() {
  return <div className="feature-grid">{featureCards.map((feature) => <article className={`feature-card accent-${feature.color}`} key={feature.title}>
    <div className="feature-symbol">{feature.symbol === 'zap' ? <Zap size={46} strokeWidth={1.8} /> : feature.symbol}</div>
    <h2>{feature.title}</h2><p>{feature.description}</p><span className="feature-line" /><span className="feature-phase">{feature.phase}</span>
  </article>)}</div>
}

// Decorative boards for the hero duel (sample digits; negative = player entry).
const YOUR_BOARD = [0, 0, -4, 6, 7, 0, -9, 1, 2, -6, 7, 2, 0, 0, -5, 3, 4, 0, 1, 9, 0, -3, -4, 2, 0, 0, -7, 0, 0, 0, -9, 7, 6, 0, -2, 3, -4, 2, 6, 0, 0, -3, 7, 9, 0, 7, 1, 0, 0, -2, 4, 8, 0, -6, 0, 0, -1, 5, 3, 0, 0, -8, 4, 2, -8, 7, 0, 0, -9, 6, 3, 0, 3, 4, 0, 0, 0, -8, 6, 1, -9]
const TETROMINOES = [
  { cls: 't-o', style: { left: '6.6%', top: '178px' } }, { cls: 't-i', style: { left: '47.9%', top: '48px' } }, { cls: 't-dash', style: { left: '89.5%', top: '38px' } },
]
const STEPS = [
  { n: '01', title: 'SOLVE', text: 'Same rules you know. In Battle you each get a different puzzle at the same difficulty, so copying gets you nowhere.' },
  { n: '02', title: 'CHARGE', text: `Rows and columns add ${rules.rewards.row} energy, a full box adds ${rules.rewards.box}. Each pays once per round, up to ${rules.maxEnergy}.` },
  { n: '03', title: 'STRIKE', text: 'Spend energy to hit their board: fog it, freeze their input, scramble it, or shield up.' },
]
const ARSENAL: Record<Skill, { kicker: string; text: string }> = {
  fog: { kicker: 'CHEAPEST HIT', text: `Hides their whole board for ${seconds(rules.skills.fog.durationMs)} seconds.` },
  freeze: { kicker: 'CHEAP STALL', text: `Locks their input for ${seconds(rules.skills.freeze.durationMs)} seconds. Then ${seconds(rules.freezeImmunityMs)}s of freeze immunity.` },
  scramble: { kicker: 'PURE CHAOS', text: `Scrambles their whole board for ${seconds(rules.skills.scramble.durationMs)} seconds.` },
  shield: { kicker: 'FULL BANK', text: `Blocks the next attack that lands within ${seconds(rules.skills.shield.durationMs)} seconds.` },
}
// Real rules instead of sample match events (no fake player activity).
const TICKER = ['FIRST TO FILL WINS', `ROW +${rules.rewards.row} · BOX +${rules.rewards.box} ENERGY`, 'FOG HIDES THEIR BOARD', 'FREEZE LOCKS THEIR INPUT', 'SHIELD BLOCKS ONE ATTACK', 'BEST OF THREE', 'DRAWS REPLAY ON A FRESH GRID']
const ORDINAL = ['1ST', '2ND', '3RD', '4TH', '5TH']

function HighScores() {
  const session = useAuth((s) => s.session)
  const [rows, setRows] = useState<LeaderboardEntry[] | null>(null)
  useEffect(() => {
    if (!session) return
    let active = true
    void loadLeaderboard().then((data) => { if (active) setRows(data.filter((e) => e.profiles?.username).slice(0, 5)) }).catch(() => { if (active) setRows([]) })
    return () => { active = false }
  }, [session])
  const shown = session ? rows : null
  return <section className="high-scores" aria-labelledby="high-scores-title">
    <header><h2 id="high-scores-title">HIGH SCORES</h2><span className="mono-label green">SEASON 01 · LIVE</span></header>
    <ol>{shown && shown.length ? shown.map((e, i) => <li key={e.user_id} className={i === 0 ? 'is-first' : ''}>
      <Link to={`/players/${encodeURIComponent(e.profiles!.username)}`}><span className="hs-place">{ORDINAL[i]}</span><span className="hs-name">{e.profiles!.username.toUpperCase()}</span><span className="hs-meta">{e.ranked_matches} MATCHES</span><span className="hs-rating">{e.rating.toLocaleString('en-US')}</span></Link>
    </li>) : <li className="hs-empty">{!session ? <><span>Season standings are visible to signed-in players.</span><Link to="/login?next=%2Fleaderboard" className="text-link">LOG IN <ArrowRight size={14} /></Link></> : shown ? <span>No ranked players yet. Be the first.</span> : <span role="status">Loading standings…</span>}</li>}</ol>
  </section>
}

export function Landing() {
  return <div className="landing">
    <section className="hero" aria-labelledby="hero-heading">
      <div className="hero-grid" aria-hidden="true" /><div className="hero-slab" aria-hidden="true" />
      <MusicToggle />
      <div className="hero-pixels" aria-hidden="true">{TETROMINOES.map((t, i) => <i key={t.cls} className={t.cls} style={{ ...t.style, '--drift-x': `${i % 2 ? 8 : -8}px`, '--drift-y': '-14px', '--drift-time': `${9 + i * 2}s`, '--drift-delay': `${-i * 2}s` } as CSSProperties} />)}</div>
      <div className="hero-content">
        <div className="hero-live"><span className="tag tag-gold">SEASON 01</span><OnlinePlayersLabel /></div>
        <h1 id="hero-heading"><span className="hero-sudoku">SUDOKU</span><span className="hero-but">BUT IT&apos;S A</span><span className="hero-contact">CONTACT</span><span className="hero-sport">SPORT.</span></h1>
        <p className="hero-lede">Race a real opponent, live. Clear rows and boxes to charge attacks, then fog, freeze and scramble their board while you watch every move they make.</p>
        <div className="hero-buttons"><Link to="/play" className="button">PLAY NOW</Link><Link to="/rooms/new" className="button button-outline hero-create">CREATE ROOM</Link><Link to="/practice" className="button button-outline hero-practice-mobile">PRACTICE SOLO</Link></div>
        <Link to="/practice" className="hero-practice">OR WARM UP SOLO <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="hero-duel" aria-hidden="true">
        <div className="duel-card duel-rival decorative-board" style={{ '--board-angle': '6deg' } as CSSProperties}>
          <div className="duel-head"><span className="player-avatar avatar-red">RV</span><div><b>RIVAL</b><span className="duel-progress"><i style={{ width: '48%' }} /></span></div><strong>48%</strong></div>
          <MiniBoard values={Array(81).fill(0)} className="duel-board" />
        </div>
        <div className="vs-plate">VS</div>
        <div className="duel-card duel-you decorative-board" style={{ '--board-angle': '-3deg' } as CSSProperties}>
          <div className="duel-head"><span className="player-avatar">YOU</span><div><b>YOU</b><span className="duel-progress"><i style={{ width: '62%' }} /></span></div><strong>62%</strong></div>
          <MiniBoard values={YOUR_BOARD} selected={40} className="duel-board" />
        </div>
        <span className="attack-card attack-fog duel-attack"><span className="attack-glyph"><img src={ATTACK_ICON.fog} width="24" height="24" alt="" /></span><span className="attack-text"><strong>FOG</strong><small>Hides their board · {seconds(rules.skills.fog.durationMs)}s</small></span><span className="attack-meta"><CostBlocks cost={rules.skills.fog.cost} /></span></span>
      </div>
    </section>

    <div className="ticker" aria-hidden="true"><div>{[...TICKER, ...TICKER].map((t, i) => <span key={i}>{t}<i /></span>)}</div></div>

    <section className="duel-steps container" aria-labelledby="steps-title">
      <header><span className="mono-label yellow">HOW A DUEL WORKS</span><h2 id="steps-title">FIRST TO FILL WINS.</h2><p>Everything else is how you slow them down.</p></header>
      <ol>{STEPS.map((s, i) => <li key={s.n}><span className="step-n" aria-hidden="true">{s.n}</span><h3>{s.title}</h3><p>{s.text}</p>
        {i === 0 && <span className="step-row" aria-hidden="true">{[8, 6, 7, 0, 3, 0, 9, 1, 2].map((d, j) => <i key={j} className={d ? '' : 'gap'}>{d || ''}</i>)}</span>}
        {i === 1 && <span className="step-energy" aria-hidden="true"><span>{[0, 1, 2, 3, 4].map((j) => <i key={j} className={j < 3 ? 'on' : ''} />)}</span><small>ROW +{rules.rewards.row}  ·  COL +{rules.rewards.column}  ·  BOX +{rules.rewards.box}</small></span>}
        {i === 2 && <span className="step-attacks" aria-hidden="true">{SKILLS.map((k) => <i key={k} className={`attack-${k}`}><img src={ATTACK_ICON[k]} width="24" height="24" alt="" /></i>)}</span>}
      </li>)}</ol>
    </section>

    <section className="arsenal container" aria-labelledby="arsenal-title">
      <header><div><span className="mono-label yellow">THE ARSENAL</span><h2 id="arsenal-title">FOUR WAYS TO<br />RUIN THEIR DAY.</h2></div><p>One energy pool for all four, with a {seconds(rules.cooldownMs)}s shared cooldown between attacks. Spend early to stall a fast opener, or bank it for a late swing.</p></header>
      <ul>{SKILLS.map((k) => <li key={k} className={`arsenal-card attack-${k}`}>
        <span className="arsenal-pips" aria-label={`${rules.skills[k].cost} energy`}>{Array.from({ length: rules.skills[k].cost }, (_, j) => <i key={j} />)}</span>
        <img src={`/v3/arsenal-${k}.svg`} width="96" height="96" alt="" />
        <div><span className="mono-label">{ARSENAL[k].kicker}</span><h3>{k.toUpperCase()}</h3><p>{ARSENAL[k].text}</p></div>
      </li>)}</ul>
    </section>

    <section className="landing-finale container">
      <HighScores />
      <aside className="seat-open"><h2>YOUR SEAT<br />IS OPEN.</h2><p>No install. Guests can jump straight into Practice, no account needed.</p><div><Link to="/play" className="button button-gold">PLAY NOW</Link><OnlineCount className="mono-label yellow" /></div></aside>
    </section>
  </div>
}
