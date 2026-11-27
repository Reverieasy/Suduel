import { Link } from 'react-router'
import { Wordmark } from '../../components/Wordmark'
import { BoardSkin, MiniBoard } from '../../components/ui/BoardSkin'
import { OnlineCount } from '../presence/OnlinePlayers'

export type AuthArtMode = 'login' | 'register' | 'forgot' | 'reset'
const BAND: Record<AuthArtMode, string> = { login: 'PLAYER 1 · PRESS START', register: 'NEW CHALLENGER APPROACHING!', forgot: 'CONTINUE? 10 · 9 · 8', reset: 'CONTINUE? 10 · 9 · 8' }
const TAGLINE: Record<AuthArtMode, string> = { login: 'Welcome back. Your grid is waiting.', register: 'Sudoku, but it hits back.', forgot: 'Lost your key? Grab a new one.', reset: 'Almost back in the arena.' }

/** Auth left panel (13, 38–40): blue/red split, Classic Blue vs Inferno boards, VS plate, marquee band. */
export function AuthArt({ mode }: { mode: AuthArtMode }) {
  const band = Array.from({ length: 6 }, () => BAND[mode])
  return <aside className="auth-art" aria-hidden="true">
    <div className="auth-art-top"><Link to="/" tabIndex={-1} className="auth-logo"><Wordmark /></Link><OnlineCount className="auth-live-chip" /></div>
    <BoardSkin skin="classic" className="auth-board auth-board-you"><MiniBoard /></BoardSkin>
    <BoardSkin skin="inferno" className="auth-board auth-board-rival"><MiniBoard /></BoardSkin>
    <span className="auth-vs">VS</span>
    <div className="auth-band"><div>{band.map((t, i) => <span key={i}>{t}<i /></span>)}</div><div aria-hidden="true">{band.map((t, i) => <span key={i}>{t}<i /></span>)}</div></div>
    <p className="auth-tagline">{TAGLINE[mode]}</p>
    <div className="auth-mobile-tiles"><span>S</span><span>U</span><span className="b">D</span><span className="b">U</span><span className="r">E</span><span className="r">L</span><span /><span className="y">VS</span><span /></div>
  </aside>
}
