import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Check, Mail, X } from 'lucide-react'
import { Alert } from '../../components/ui/Feedback'

type State = 'verified' | 'inbox' | 'error'
const TONE: Record<State, string> = { verified: 'green', inbox: 'yellow', error: 'red' }

/** V3 / 41–43 verification card: verified, check your inbox, link error. */
export function VerifyCard({ state, email, detail, next = '/play', busy, onResend, message, error }: { state: State; email?: string; detail?: ReactNode; next?: string; busy?: boolean; onResend?: () => void; message?: string | null; error?: string | null }) {
  const Icon = state === 'verified' ? Check : state === 'inbox' ? Mail : X
  return <section className={`verify-card tone-${TONE[state]}`} aria-labelledby="verify-title">
    <span className="verify-icon" aria-hidden="true"><Icon size={30} strokeWidth={2.2} /></span>
    <span className="mono-label">{state === 'verified' ? 'EMAIL VERIFIED' : state === 'inbox' ? 'ONE MORE STEP' : 'VERIFICATION FAILED'}</span>
    <h1 id="verify-title">{state === 'verified' ? 'YOU’RE IN.' : state === 'inbox' ? 'CHECK YOUR INBOX.' : 'THAT LINK DIDN’T WORK.'}</h1>
    <p>{detail ?? (state === 'verified' ? 'Your account is verified. Your rating, titles and match history now save to it.' : state === 'inbox' ? 'We sent a verification link. Open it on this device to finish signing up.' : 'It may have expired or already been used. Request a fresh one and try again.')}</p>
    {email && <span className="verify-email"><Mail size={14} aria-hidden="true" />{email}</span>}
    {error && <Alert>{error}</Alert>}{message && <Alert tone="success">{message}</Alert>}
    <div className="verify-actions">
      {state === 'verified' && <><Link to={next} className="button button-gold">START PLAYING</Link><Link to="/profile" className="button button-outline">VIEW PROFILE</Link></>}
      {state === 'inbox' && <>{onResend ? <button className="button button-outline" disabled={busy} onClick={onResend}>RESEND EMAIL</button> : <Link to="/login" className="button button-outline">RESEND EMAIL</Link>}<Link to={`/login?next=${encodeURIComponent(next)}`} className="button button-outline">BACK TO SIGN IN</Link></>}
      {state === 'error' && <><Link to="/login" className="button button-red">SEND A NEW LINK</Link><Link to={`/login?next=${encodeURIComponent(next)}`} className="button button-outline">BACK TO SIGN IN</Link></>}
    </div>
  </section>
}
