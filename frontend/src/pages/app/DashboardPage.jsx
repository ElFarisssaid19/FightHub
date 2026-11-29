import { useCurrentUser } from '../../features/auth/useAuth'
import { CoachDashboard } from './dashboard/CoachDashboard'
import { SuperAdminDashboard } from './dashboard/SuperAdminDashboard'

/** The dashboard of the signed-in user's role. */
export function DashboardPage() {
  const user = useCurrentUser()

  return user?.role === 'super_admin' ? (
    <SuperAdminDashboard user={user} />
  ) : (
    <CoachDashboard user={user} />
  )
}
