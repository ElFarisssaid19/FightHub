/*
 * Everything behind /app, loaded as one lazy chunk (see src/routes.jsx) so the
 * landing page does not ship the dashboard, charts and app layout.
 */
export { AppLayout } from '../../components/layout/AppLayout'
export { InviteCodesPage } from './codes/InviteCodesPage'
export { DashboardPage } from './DashboardPage'
export { ProfilePage } from './ProfilePage'
export {
  AppNotFoundPage,
  ClubsPage,
  FightersPage,
  TournamentsPage,
} from './placeholders'
