import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../auth/store'
import { RoomSetup, type RoomMode } from '../multiplayer/RoomSetup'
import '../../styles/v3/play.css'

type Row = { key: string; title: string; meta: string; bar: string; to?: string; mode?: RoomMode }
const ROWS: Row[] = [
  { key: 'practice', title: 'PRACTICE', meta: 'SOLO · NO ACCOUNT NEEDED', bar: 'green', to: '/practice' },
  { key: 'classic', title: 'CLASSIC RACE', meta: '1 ROUND · NO ATTACKS', bar: 'cyan', mode: 'classic' },
  { key: 'battle', title: 'BATTLE', meta: 'BEST OF 3 · ATTACKS ON', bar: 'blue', mode: 'battle' },
  { key: 'private', title: 'PRIVATE MATCH', meta: 'INVITE A FRIEND · YOUR RULES', bar: 'ink' },
  { key: 'ranked', title: 'RANKED', meta: 'SEASON 01 · MATCHMADE', bar: 'yellow', to: '/ranked' },
]

/** V3 / 06 Play: mode list plus the private match setup panel. Also mounted at /rooms/new. */
export function Modes() {
  const [search] = useSearchParams()
  const signedIn = !!useAuth((s) => s.session)
  const [mode, setMode] = useState<RoomMode>(search.get('mode') === 'battle' ? 'battle' : 'classic')
  const setup = useRef<HTMLElement>(null)
  const focusSetup = () => { setup.current?.focus(); setup.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }
  return <div className="play-page">
    <section className="mode-select" aria-labelledby="play-title">
      <header><span className="mono-label yellow">SELECT MODE</span><h1 id="play-title">HOW DO YOU WANT TO PLAY?</h1></header>
      <ul className="mode-list">{ROWS.map((row) => {
        const content = <><i className={`mode-bar bar-${row.bar}`} aria-hidden="true" /><span><strong>{row.title}</strong><small>{row.meta}</small></span><ArrowRight size={22} aria-hidden="true" /></>
        const active = row.key === 'private'
        return <li key={row.key}>{row.to
          ? <Link to={row.to} className="mode-row">{content}</Link>
          : <button type="button" className={`mode-row${active ? ' is-active' : ''}${row.mode === mode ? ' is-picked' : ''}`} aria-pressed={row.mode ? row.mode === mode : undefined} onClick={() => { if (row.mode) setMode(row.mode); focusSetup() }}>{content}</button>}
        </li>
      })}</ul>
    </section>
    <RoomSetup ref={setup} mode={mode} onModeChange={setMode} signedIn={signedIn} />
  </div>
}
