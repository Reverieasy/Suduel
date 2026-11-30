import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { ArrowRight, Menu, Volume2, X } from 'lucide-react'
import { Wordmark } from '../components/Wordmark'
import { Avatar } from '../components/Avatar'
import { useAuth } from '../features/auth/store'
import { AudioSettings } from '../features/audio/AudioSettings'
import { requireBackend } from '../lib/supabase'
import { ReturnToGame } from '../features/multiplayer/ReturnToGame'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { tierTone, useMyRating } from '../features/ranked/useMyRating'

type NavItem = { to: string; label: string; bar?: 'yellow' | 'green' }
// Shop is added to the signed-in nav once its page ships (Phase 4).
const SHOP_ENABLED = true
const signedInLinks: NavItem[] = [{ to: '/play', label: 'Play' }, { to: '/ranked', label: 'Ranked' }, { to: '/leaderboard', label: 'Leaderboard' }, { to: '/community', label: 'Community' }, { to: '/locker', label: 'Locker' }, ...(SHOP_ENABLED ? [{ to: '/shop', label: 'Shop' }] : [])]
const guestLinks: NavItem[] = [{ to: '/practice', label: 'Practice' }, { to: '/how-to-play', label: 'How to Play' }, { to: '/features', label: 'Features' }, { to: '/leaderboard', label: 'Leaderboard' }]
const mobileSignedIn: NavItem[] = [{ to: '/play', label: 'Play' }, { to: '/ranked', label: 'Ranked', bar: 'yellow' }, { to: '/practice', label: 'Practice', bar: 'green' }, { to: '/leaderboard', label: 'Leaderboard' }, { to: '/community', label: 'Community' }, { to: '/locker', label: 'Locker' }, ...(SHOP_ENABLED ? [{ to: '/shop', label: 'Shop' }] : []), { to: '/how-to-play', label: 'How to Play' }, { to: '/features', label: 'Features' }]
const mobileGuest: NavItem[] = [{ to: '/play', label: 'Play' }, { to: '/practice', label: 'Practice', bar: 'green' }, { to: '/how-to-play', label: 'How to Play' }, { to: '/features', label: 'Features' }, { to: '/leaderboard', label: 'Leaderboard' }]
const footerLinks = [{ to: '/practice', label: 'Practice' }, { to: '/how-to-play', label: 'How to Play' }, { to: '/features', label: 'Features' }, { to: '/leaderboard', label: 'Leaderboard' }, { to: '/community', label: 'Community' }]
const AUTH_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password']
const titles: Record<string, string> = { '/': 'Home', '/play': 'Play', '/ranked': 'Ranked', '/leaderboard': 'Leaderboard', '/community': 'Community', '/locker': 'Locker', '/practice': 'Practice', '/how-to-play': 'How to Play', '/features': 'Features', '/login': 'Log In', '/register': 'Sign Up', '/profile': 'Profile', '/auth/callback': 'Email Verification' }

export function Shell() {
  const [menu, setMenu] = useState(false)
  const [account, setAccount] = useState(false)
  const [soundSettings, setSoundSettings] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { session, profile, loading } = useAuth()
  const rating = useMyRating(session?.user.id)
  const [signoutError, setSignoutError] = useState<string | null>(null)
  const accountRef = useRef<HTMLDivElement>(null)
  async function logout() {
    const { error } = await requireBackend().auth.signOut()
    if (error) setSignoutError('Network hiccup. Try again in a moment.')
    else { setMenu(false); setAccount(false); navigate('/') }
  }
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(location.pathname)
  useEffect(() => {
    if (previousPath.current !== location.pathname) { main.current?.focus(); window.scrollTo(0, 0); previousPath.current = location.pathname }
    const path = location.pathname
    const name = titles[path] ?? (path.startsWith('/room') ? 'Private Match' : path.startsWith('/players/') ? 'Player' : path.startsWith('/rooms/') ? 'Private Match' : path.includes('password') ? 'Password Recovery' : 'Page Not Found')
    document.title = `${name} · SUDUEL`
  }, [location.pathname])
  useEffect(() => {
    if (!account) return
    const close = (event: MouseEvent) => { if (!accountRef.current?.contains(event.target as Node)) setAccount(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [account])
  useEffect(() => { document.body.classList.toggle('menu-open', menu); return () => document.body.classList.remove('menu-open') }, [menu])

  const username = profile?.username ?? 'Player'
  const ratingLine = rating ? `${rating.rating.toLocaleString('en-US')} · ${rating.rank.label}` : null
  const links = session ? signedInLinks : guestLinks
  const mobileLinks = session ? mobileSignedIn : mobileGuest
  const closeMenu = () => setMenu(false)

  return <div className={`app-shell${AUTH_ROUTES.includes(location.pathname) ? ' route-auth' : ''}`}>
    <a href="#main" className="skip-link">Skip to content</a>
    <header className={`site-header${menu ? ' is-menu-open' : ''}`}><div className="header-inner">
      <Link to="/" className="brand-link" aria-label="SUDUEL home" onClick={closeMenu}><Wordmark /></Link>
      <nav className="desktop-nav" aria-label="Main navigation">{links.map((link) => <NavLink key={link.to} to={link.to}>{link.label}</NavLink>)}</nav>
      <div className="header-actions">
        {loading ? <span role="status" className="eyebrow">CONNECTING…</span> : session ? <>
          {rating && <Link to="/ranked/tiers" className="topbar-rating" aria-label={`Rating ${rating.rating}, ${rating.rank.label}`}><strong>{rating.rating.toLocaleString('en-US')}</strong><span className={tierTone(rating.rank.tier)}>{rating.rank.placing ? `PLACEMENTS ${rating.rank.placements}/5` : rating.rank.label}</span></Link>}
          <button className="square-button" aria-label="Sound and accessibility settings" onClick={() => setSoundSettings(true)}><Volume2 size={20} /></button>
          <div className="account-menu" ref={accountRef} onKeyDown={(e) => { if (e.key === 'Escape') setAccount(false) }}>
            <button className="avatar-button" aria-haspopup="menu" aria-expanded={account} aria-label={`Account menu for ${username}`} onClick={() => setAccount(!account)}><Avatar name={username} url={profile?.avatar_url} /></button>
            {account && <div className="account-dropdown" role="menu">
              <div className="account-summary"><strong>{username.toUpperCase()}</strong>{ratingLine && <span>{ratingLine}</span>}</div>
              <Link role="menuitem" to="/profile" onClick={() => setAccount(false)}>PROFILE</Link>
              <Link role="menuitem" to="/rooms/new" onClick={() => setAccount(false)}>PRIVATE ROOM</Link>
              <button role="menuitem" onClick={() => void logout()}>LOG OUT</button>
            </div>}
          </div>
        </> : <>
          <button className="square-button" aria-label="Sound and accessibility settings" onClick={() => setSoundSettings(true)}><Volume2 size={20} /></button>
          <Link to="/login" className="login-link">LOG IN</Link><Link to="/register" className="button button-small">SIGN UP</Link>
        </>}
      </div>
      <div className="mobile-actions">
        {session ? <Link to="/profile" className="avatar-link" aria-label="Your profile" onClick={closeMenu}><Avatar name={username} url={profile?.avatar_url} size={36} /></Link> : !loading && <Link to="/login" className="login-link" onClick={closeMenu}>LOG IN</Link>}
        <button className="mobile-menu-button" aria-expanded={menu} aria-controls="mobile-navigation" aria-label={menu ? 'Close navigation' : 'Open navigation'} onClick={() => setMenu(!menu)}>{menu ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </div>
    {menu && <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation" onKeyDown={(e) => { if (e.key === 'Escape') setMenu(false) }}>
      <div className="mobile-nav-items">{mobileLinks.map((link) => <NavLink to={link.to} key={link.to} onClick={closeMenu} className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}${link.bar ? ` bar-${link.bar}` : ''}`}><span><i aria-hidden="true" />{link.label}</span><ArrowRight size={20} aria-hidden="true" /></NavLink>)}</div>
      <div className="mobile-account">
        {session ? <div className="mobile-account-id"><Avatar name={username} url={profile?.avatar_url} /><div><strong>{username.toUpperCase()}</strong>{ratingLine && <span>{ratingLine}</span>}</div></div> : null}
        <div className="mobile-account-actions">
          <button className="sound-chip" onClick={() => { setSoundSettings(true); closeMenu() }}><Volume2 size={16} aria-hidden="true" />SOUND</button>
          {session ? <button className="button button-outline" onClick={() => void logout()}>SIGN OUT</button> : <Link to="/register" className="button" onClick={closeMenu}>SIGN UP</Link>}
        </div>
      </div>
    </nav>}
    </header>
    {soundSettings && <AudioSettings onClose={() => setSoundSettings(false)} />}
    {signoutError && <div className="toast-slot"><div className="header-toast" role="alert"><div><strong>COULDN’T SIGN YOU OUT</strong><p>{signoutError}</p></div><button className="button button-outline" onClick={() => { setSignoutError(null); void logout() }}>RETRY</button></div></div>}
    <main id="main" ref={main} tabIndex={-1}><ErrorBoundary key={location.pathname}><Outlet /></ErrorBoundary></main>
    <ReturnToGame/>
    <footer className="site-footer"><Link to="/" aria-label="SUDUEL home"><Wordmark /></Link>
      <nav aria-label="Footer">{footerLinks.map((link) => <Link key={link.to} to={link.to}>{link.label}</Link>)}</nav>
      <p className="footer-credit">© 2026 SUDUEL · Created by Ivan Callejo</p>
    </footer>
  </div>
}
