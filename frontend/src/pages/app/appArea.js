/*
 * Everything behind /app, loaded as one lazy chunk (see src/routes.jsx) so the
 * landing page does not ship the dashboard, charts and app layout.
 */
export { AppLayout } from '../../components/layout/AppLayout'
export { DashboardPage } from './DashboardPage'
export {
  AppNotFoundPage,
  ClubsPage,
  FightersPage,
  InviteCodesPage,
  TournamentsPage,
} from './placeholders'
