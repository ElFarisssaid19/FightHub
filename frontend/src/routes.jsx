import { GuestOnly, RequireAuth, RequireRole } from './components/auth/guards'
import { PublicLayout } from './components/layout/PublicLayout'
import { RouteFallback } from './components/layout/RouteFallback'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage'
import { LandingPage } from './pages/LandingPage'
import { NotFoundPage } from './pages/NotFoundPage'

/**
 * Lazy component from the /app chunk (one chunk for the whole area).
 * Function form on purpose: React Router mutates a lazy *object* once it has
 * resolved it, which breaks route objects shared by several routers (tests).
 */
const fromAppArea = (name) => async () => ({
  Component: (await import('./pages/app/appArea'))[name],
})

/*
 * Styleguide: development only. In a production build `import.meta.env.DEV`
 * is the literal `false`, so this branch and its dynamic import are dropped
 * and the chunk is never emitted.
 */
const devRoutes = import.meta.env.DEV
  ? [
      {
        path: 'design',
        lazy: async () => ({
          Component: (await import('./pages/DesignPage')).DesignPage,
        }),
      },
    ]
  : []

/** Route tree, shared by the browser router and the tests (memory router). */
export const routes = [
  {
    path: '/',
    Component: PublicLayout,
    HydrateFallback: RouteFallback,
    children: [
      { index: true, Component: LandingPage },
      {
        // Signed-in users are sent to /app.
        Component: GuestOnly,
        children: [
          { path: 'login', Component: LoginPage },
          { path: 'register', Component: RegisterPage },
          { path: 'forgot-password', Component: ForgotPasswordPage },
          { path: 'reset-password', Component: ResetPasswordPage },
        ],
      },
      ...devRoutes,
      { path: '*', Component: NotFoundPage },
    ],
  },
  {
    path: '/app',
    // Visitors are sent to /login (with the page to come back to).
    Component: RequireAuth,
    HydrateFallback: RouteFallback,
    children: [
      {
        lazy: fromAppArea('AppLayout'),
        HydrateFallback: RouteFallback,
        children: [
          { index: true, lazy: fromAppArea('DashboardPage') },
          { path: 'profil', lazy: fromAppArea('ProfilePage') },
          { path: 'fighters', lazy: fromAppArea('FightersPage') },
          { path: 'fighters/nouveau', lazy: fromAppArea('FighterFormPage') },
          { path: 'fighters/:id', lazy: fromAppArea('FighterProfilePage') },
          {
            path: 'fighters/:id/modifier',
            lazy: fromAppArea('FighterFormPage'),
          },
          { path: 'tournois', lazy: fromAppArea('TournamentsPage') },
          { path: 'tournois/:id', lazy: fromAppArea('TournamentPage') },
          {
            element: <RequireRole roles={['super_admin']} />,
            children: [
              {
                path: 'tournois/nouveau',
                lazy: fromAppArea('TournamentFormPage'),
              },
              {
                path: 'tournois/:id/modifier',
                lazy: fromAppArea('TournamentFormPage'),
              },
              { path: 'salles', lazy: fromAppArea('ClubsPage') },
              { path: 'salles/:id', lazy: fromAppArea('ClubDetailsPage') },
              { path: 'codes', lazy: fromAppArea('InviteCodesPage') },
            ],
          },
          {
            element: <RequireRole roles={['coach']} />,
            children: [{ path: 'ma-salle', lazy: fromAppArea('MyClubPage') }],
          },
          { path: '*', lazy: fromAppArea('AppNotFoundPage') },
        ],
      },
    ],
  },
]
