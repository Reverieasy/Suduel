import { Navigate, useSearchParams } from 'react-router'
import { useAuth } from './store'
import { safeNext } from './validation'
import { VerifyCard } from './VerifyCard'
import { Loader } from '../../components/ui/Loader'
import '../../styles/v3/auth.css'

export function AuthCallback() {
  const { session, loading, recovery } = useAuth()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const error = params.get('error_description') ?? new URLSearchParams(window.location.hash.slice(1)).get('error_description')
  if (loading) return <Loader label="CONNECTING…" detail="CONFIRMING YOUR SESSION" />
  if ((recovery || params.get('recovery') === '1') && session) return <Navigate replace to="/reset-password" />
  return <div className="verify-page">{error
    ? <VerifyCard state="error" next={next} detail={`${error.replace(/\.$/, '')}. Request a fresh one and try again.`} />
    : session ? <VerifyCard state="verified" next={next} />
      : <VerifyCard state="inbox" next={next} detail="If you opened the email on another device, verification may already be complete. Sign in to continue, or request a new confirmation link." />}</div>
}
