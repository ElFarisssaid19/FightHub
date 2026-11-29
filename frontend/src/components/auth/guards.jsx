import { RefreshCw } from 'lucide-react'
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { useMe } from '../../features/auth/useAuth'
import {
  loginPath,
  safeRedirect,
  wasSignedOut,
} from '../../features/auth/session'
import { RouteFallback } from '../layout/RouteFallback'
import { Backdrop } from '../backdrop/Backdrop'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { GlassPanel } from '../ui/GlassPanel'
import { Spinner } from '../ui/Spinner'

/** The API could not tell who is signed in (network error, 500). */
function SessionError({ onRetry }) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <Backdrop />
      <GlassPanel animated={false} className="w-full max-w-md">
        <EmptyState
          icon={RefreshCw}
          title="Connexion au serveur impossible"
          description="Impossible de vérifier votre session. Vérifiez votre connexion, puis réessayez."
          action={<Button onClick={onRetry}>Réessayer</Button>}
        />
      </GlassPanel>
    </div>
  )
}

/**
 * Signed-in users only. Visitors go to /login, with the page to return to
 * (unless they just signed out).
 */
export function RequireAuth() {
  const { data: user, isPending, isError, refetch } = useMe()
  const location = useLocation()

  if (isPending) return <RouteFallback />
  if (isError && !user) return <SessionError onRetry={() => refetch()} />
  if (!user) {
    return (
      <Navigate to={wasSignedOut() ? '/login' : loginPath(location)} replace />
    )
  }

  return <Outlet />
}

/**
 * Users with one of `roles` only (inside RequireAuth). Others go back to the
 * dashboard.
 *
 * @param {{ roles: Array<'super_admin' | 'coach'> }} props
 */
export function RequireRole({ roles }) {
  const { data: user } = useMe()

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/app" replace />
  }

  return <Outlet />
}

/**
 * Sign-in, sign-up and password pages: signed-in users go to the app (or to
 * the `redirect` page they were sent from).
 */
export function GuestOnly() {
  const { data: user, isPending } = useMe()
  const [searchParams] = useSearchParams()

  if (isPending) {
    return (
      <div className="flex justify-center py-24 text-chalk-muted">
        <GlassPanel animated={false} level={3} className="p-4">
          <Spinner label="Vérification de la session…" />
        </GlassPanel>
      </div>
    )
  }
  if (user) {
    return <Navigate to={safeRedirect(searchParams.get('redirect'))} replace />
  }

  return <Outlet />
}
