import { useEffect, useState, type FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, X } from 'lucide-react'
import { appUrl, backendConfigured, requireBackend } from '../../lib/supabase'
import { Alert } from '../../components/ui/Feedback'
import { RankEmblem } from '../../components/ui/RankEmblem'
import type { RankTier } from '../../components/ui/kit'
import { useAuth } from './store'
import { registrationError, safeNext } from './validation'
import { AuthArt } from './AuthArt'
import { VerifyCard } from './VerifyCard'
import '../../styles/v3/auth.css'

type Mode = 'login' | 'register' | 'forgot' | 'reset'
const EYEBROW: Record<Mode, string> = { login: 'PRESS START', register: 'NEW PLAYER', forgot: 'ACCOUNT RECOVERY', reset: 'ACCOUNT RECOVERY' }
const TITLE: Record<Mode, string> = { login: 'WELCOME BACK.', register: 'JOIN THE ARENA.', forgot: 'FORGOT YOUR PASSWORD?', reset: 'SET A NEW PASSWORD.' }
const SUBMIT: Record<Mode, string> = { login: 'SIGN IN', register: 'CREATE ACCOUNT', forgot: 'SEND RESET LINK', reset: 'SAVE NEW PASSWORD' }
const TIERS: RankTier[] = ['unranked', 'bronze', 'silver', 'gold', 'platinum', 'diamond', 'grandmaster']

// Same requirements as registrationError / the reset check: 10+ chars, upper, lower, number.
const CHECKS: [string, (p: string) => boolean][] = [['At least 10 characters', (p) => p.length >= 10], ['Upper and lowercase letters', (p) => /[a-z]/.test(p) && /[A-Z]/.test(p)], ['A number', (p) => /[0-9]/.test(p)]]
const STRENGTH = ['WEAK', 'WEAK', 'FAIR', 'GOOD', 'STRONG']
function strength(p: string) { return [p.length >= 10, /[a-z]/.test(p), /[A-Z]/.test(p), /[0-9]/.test(p)].filter(Boolean).length }
const mask = (email: string) => email.replace(/^(.{0,2})[^@]*(@.*)$/, (_, a: string, b: string) => `${a}•••${b}`)

function PasswordInput({ id, name, label, value, onChange, autoComplete, minLength, describedBy, invalid }: { id: string; name: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; minLength: number; describedBy?: string; invalid?: boolean }) {
  const [shown, setShown] = useState(false)
  return <div className="field"><label htmlFor={id}>{label}</label><div className="password-wrap">
    <input id={id} name={name} type={shown ? 'text' : 'password'} required minLength={minLength} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-invalid={invalid || undefined} aria-describedby={[describedBy, invalid ? 'auth-error' : ''].filter(Boolean).join(' ') || undefined} />
    <button type="button" className="reveal" onClick={() => setShown(!shown)} aria-label={`${shown ? 'Hide' : 'Show'} ${name === 'confirmation' ? 'confirmation' : 'password'}`} aria-controls={id} aria-pressed={shown}>{shown ? <EyeOff size={18} /> : <Eye size={18} />}</button>
  </div></div>
}

export function AuthPage({ mode = 'login' }: { mode?: Mode }) {
  const { session, loading } = useAuth()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const next = safeNext(search.get('next'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [registered, setRegistered] = useState<string | null>(null)
  const [usernameError, setUsernameError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  // Group E: which field the current error belongs to; focus moves to it (or to the error alert) after each failed submit.
  const [errorField, setErrorField] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => { if (!attempt) return; const target = document.getElementById(errorField ?? 'auth-error'); target?.focus() }, [attempt, errorField])
  const fail = (message: string, field: string | null = null) => { setError(message); setErrorField(field); setAttempt((n) => n + 1) }
  if (session?.user.email_confirmed_at && !loading && mode === 'login') return <Navigate replace to={next} />
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const username = String(fields.get('username') ?? '').trim()
    setError(null); setMessage(null); setUsernameError(null); setErrorField(null)
    if (mode === 'register') {
      const invalid = registrationError(username, email.trim(), password, confirmation)
      if (invalid) { fail(invalid, !/^[A-Za-z0-9_]{3,20}$/.test(username) ? 'username' : !/^[^s@]+@[^s@]+.[^s@]+$/.test(email.trim()) ? 'email' : password !== confirmation && password.length >= 10 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /[0-9]/.test(password) ? 'confirmation' : 'password'); return }
    }
    // Our own checks (noValidate) so every error is linked to its field and receives focus.
    if ((mode === 'login' || mode === 'forgot') && !/^[^s@]+@[^s@]+.[^s@]+$/.test(email.trim())) { fail('Enter a valid email address.', 'email'); return }
    if (mode === 'login' && !password) { fail('Enter your password.', 'password'); return }
    if (mode === 'reset' && (password !== confirmation || password.length < 10 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password))) { fail('Use matching passwords with at least 10 characters, uppercase, lowercase and a number.', password.length >= 10 && password !== confirmation ? 'confirmation' : 'password'); return }
    setBusy(true)
    try {
      const client = requireBackend()
      if (mode === 'register') {
        // Server-side name check (ok | invalid | taken | blocked); falls back to the older availability RPC.
        // suduel_username_status isn't in the generated types yet.
        const status = await (client as unknown as SupabaseClient).rpc('suduel_username_status', { p_username: username })
        if (!status.error) {
          if (status.data === 'blocked') { setUsernameError('That username isn’t allowed.'); setErrorField('username'); setAttempt((n) => n + 1); return }
          if (status.data === 'taken') { setUsernameError('That username is taken. Please choose another.'); setErrorField('username'); setAttempt((n) => n + 1); return }
          if (status.data === 'invalid') { setUsernameError('Use 3–20 letters, numbers, or underscores.'); setErrorField('username'); setAttempt((n) => n + 1); return }
        } else {
          const available = await client.rpc('suduel_username_available', { p_username: username })
          if (available.error) throw new Error('Could not check your username. Please try again.')
          if (!available.data) { setUsernameError('That username is taken. Please choose another.'); setErrorField('username'); setAttempt((n) => n + 1); return }
        }
        const { error: signupError } = await client.auth.signUp({ email: email.trim(), password, options: { data: { username }, emailRedirectTo: appUrl(`/auth/callback?next=${encodeURIComponent(next)}`) } })
        if (signupError) {
          if (signupError.message.includes('Database error')) throw new Error('Your account could not be created. The username may have just been taken; try another.')
          if (signupError.code !== 'user_already_exists' && signupError.code !== 'email_exists') throw new Error('Signup could not be completed. Check your details and try again shortly. If you already have an account, log in or reset your password.')
        }
        setRegistered(email.trim())
      } else if (mode === 'login') {
        const { error: loginError } = await client.auth.signInWithPassword({ email: email.trim(), password })
        if (loginError) throw new Error(loginError.code === 'email_not_confirmed' ? 'Verify your email before logging in. Check your inbox or resend confirmation below.' : 'Unable to log in. Check your details and email verification, or reset your password.')
        navigate(next, { replace: true })
      } else if (mode === 'forgot') {
        const { error: resetError } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: appUrl('/auth/callback?recovery=1') })
        if (resetError) throw resetError
        setMessage('If that email has an account, a reset link is on its way. Check spam too.')
      } else {
        const { error: updateError } = await client.auth.updateUser({ password })
        if (updateError) throw updateError
        useAuth.setState({ recovery: false })
        setMessage('Password updated. You can continue to game modes.')
      }
    } catch (failure) { fail(failure instanceof Error ? failure.message : 'Something went wrong. Please try again.') }
    finally { setBusy(false) }
  }
  async function resend(address = email) {
    if (!address.trim()) { setError('Enter your email address first.'); return }
    setBusy(true); setError(null)
    try {
      const { error: resendError } = await requireBackend().auth.resend({ type: 'signup', email: address.trim(), options: { emailRedirectTo: appUrl(`/auth/callback?next=${encodeURIComponent(next)}`) } })
      if (resendError) throw resendError
      setMessage('If confirmation is available for this address, an email is on its way.')
    } catch { setError('Could not resend confirmation. Please wait and try again.') }
    finally { setBusy(false) }
  }
  const resetAvailable = mode !== 'reset' || !!session
  const withNext = (path: string) => `${path}?next=${encodeURIComponent(next)}`
  const level = strength(password)

  if (registered) return <div className="verify-page"><VerifyCard state="inbox" email={mask(registered)} busy={busy} onResend={() => void resend(registered)} message={message} error={error} /></div>

  return <div className={`auth-split auth-${mode}`}>
    <AuthArt mode={mode} />
    <section className="auth-form" aria-labelledby="auth-title">
      <span className="mono-label yellow">{EYEBROW[mode]}</span>
      <h1 id="auth-title">{TITLE[mode]}</h1>
      {(mode === 'login' || mode === 'register') && <nav className="auth-tabs" aria-label="Account"><Link to={withNext('/login')} aria-current={mode === 'login' ? 'page' : undefined}>Sign in</Link><Link to={withNext('/register')} aria-current={mode === 'register' ? 'page' : undefined}>Create account</Link></nav>}
      {mode === 'forgot' && <p className="auth-lede">Enter the email on your account and we’ll send a reset link.</p>}
      {!backendConfigured && <Alert tone="notice">Supabase is not configured. Guest practice remains available.</Alert>}
      {!resetAvailable && <Alert tone="notice">Open the reset link from your email first, or <Link to="/forgot-password">request a new link</Link>.</Alert>}
      {error && <div id="auth-error" tabIndex={-1} className="auth-error"><Alert>{error}</Alert></div>}
      <form onSubmit={submit} noValidate><fieldset disabled={busy || !backendConfigured || !resetAvailable} className="auth-fieldset">
        {mode === 'register' && <div className={`field${usernameError ? ' field-error' : ''}`}><label htmlFor="username">USERNAME</label><input id="username" name="username" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" autoComplete="username" aria-describedby={errorField === 'username' && error ? 'username-hint auth-error' : 'username-hint'} aria-invalid={usernameError || errorField === 'username' ? true : undefined} onChange={() => setUsernameError(null)} /><small id="username-hint">{usernameError ?? '3–20 letters, numbers or underscores. Shown on leaderboards.'}</small></div>}
        {mode !== 'reset' && <div className="field"><label htmlFor="email">EMAIL</label><input id="email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" aria-invalid={errorField === 'email' || undefined} aria-describedby={errorField === 'email' ? 'auth-error' : undefined} /></div>}
        {mode !== 'forgot' && <PasswordInput invalid={errorField === 'password'} id="password" name="password" label={mode === 'reset' ? 'NEW PASSWORD' : 'PASSWORD'} value={password} onChange={setPassword} minLength={mode === 'login' ? 1 : 10} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} describedBy={mode === 'register' ? 'password-strength' : undefined} />}
        {mode === 'register' && <div className="strength" id="password-strength" aria-live="polite"><span className={`lvl-${level}`}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < level ? 'on' : ''} />)}</span><small>{password ? STRENGTH[level] : '10+ · Aa · 0–9'}</small></div>}
        {(mode === 'register' || mode === 'reset') && <PasswordInput invalid={errorField === 'confirmation'} id="confirmation" name="confirmation" label="CONFIRM PASSWORD" value={confirmation} onChange={setConfirmation} minLength={10} autoComplete="new-password" />}
        {mode === 'reset' && <ul className="password-checks">{[...CHECKS, ['Passwords match', () => !!confirmation && confirmation === password] as [string, (p: string) => boolean]].map(([label, ok]) => { const pass = ok(password); return <li key={label} className={pass ? 'ok' : ''}>{pass ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}{label}<span className="sr-only">{pass ? ' (met)' : ' (not met)'}</span></li> })}</ul>}
        {mode === 'login' && <div className="auth-row"><button type="button" className="text-button" disabled={busy || !backendConfigured} onClick={() => void resend()}>Resend confirmation</button><Link to="/forgot-password" className="text-button blue">Forgot password?</Link></div>}
        <button className="button button-gold auth-submit" type="submit">{busy ? 'PLEASE WAIT…' : SUBMIT[mode]}</button>
      </fieldset></form>
      {message && <Alert tone="success">{message}</Alert>}
      {mode === 'register' && <p className="auth-note">We’ll email you a verification link.</p>}
      {(mode === 'login' || mode === 'register') && <Link to="/practice" className="auth-guest">{mode === 'login' ? 'No account? Practice as a guest' : 'Not ready? Practice as a guest'} <ArrowRight size={16} aria-hidden="true" /></Link>}
      {(mode === 'forgot' || mode === 'reset') && (mode === 'reset' && session ? <Link to="/play" className="auth-back">GAME MODES <ArrowRight size={14} aria-hidden="true" /></Link> : <Link to="/login" className="auth-back"><ArrowLeft size={14} aria-hidden="true" /> BACK TO SIGN IN</Link>)}
      {mode === 'register' && <div className="tier-strip"><span className="mono-label yellow">START UNRANKED. END A LEGEND.</span><div>{TIERS.map((t) => <RankEmblem key={t} tier={t} division={null} size={40} showPlate={false} />)}</div></div>}
    </section>
  </div>
}
