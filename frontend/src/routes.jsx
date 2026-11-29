import { PublicLayout } from './components/layout/PublicLayout'
import { RouteFallback } from './components/layout/RouteFallback'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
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
      { path: 'login', Component: LoginPage },
      { path: 'register', Component: RegisterPage },
      ...devRoutes,
      { path: '*', Component: NotFoundPage },
    ],
  },
  {
    path: '/app',
    lazy: fromAppArea('AppLayout'),
    HydrateFallback: RouteFallback,
    children: [
      { index: true, lazy: fromAppArea('DashboardPage') },
      { path: 'salles', lazy: fromAppArea('ClubsPage') },
      { path: 'codes', lazy: fromAppArea('InviteCodesPage') },
      { path: 'fighters', lazy: fromAppArea('FightersPage') },
      { path: 'tournois', lazy: fromAppArea('TournamentsPage') },
      { path: '*', lazy: fromAppArea('AppNotFoundPage') },
    ],
  },
]
