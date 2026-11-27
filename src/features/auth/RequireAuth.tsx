import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './store'
import { backendConfigured } from '../../lib/supabase'
import { Loader } from '../../components/ui/Loader'

export function RequireAuth() {
  const { loading, session } = useAuth()
  const location = useLocation()
  if (loading) return <Loader label="CONNECTING…" detail="RESTORING YOUR SESSION" />
  if (!backendConfigured || !session || !session.user.email_confirmed_at) return <Navigate replace to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} />
  return <Outlet />
}
