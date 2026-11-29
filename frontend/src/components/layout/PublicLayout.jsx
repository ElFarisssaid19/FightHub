import { LayoutDashboard, LogIn } from 'lucide-react'
import { Link, ScrollRestoration } from 'react-router'
import { useCurrentUser } from '../../features/auth/useAuth'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useScrolled } from '../../hooks/useScrolled'
import { Backdrop } from '../backdrop/Backdrop'
import { Logo } from '../brand/Logo'
import { HealthPill } from '../HealthPill'
import { Stage } from '../motion/Stage'
import { Button } from '../ui/Button'
import { GlassPanel } from '../ui/GlassPanel'
import { AnimatedOutlet } from './AnimatedOutlet'
import { GlassBar } from './GlassBar'
import { SkipLink } from './SkipLink'

/** Landing, login, register and 404: floating liquid bar, content, footer. */
export function PublicLayout() {
  const scrolled = useScrolled()
  // 360 px phones: logo and sign-in only (no empty drop for a hidden link).
  const roomy = useMediaQuery('(min-width: 40rem)')
  const user = useCurrentUser()

  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollRestoration />
      <Backdrop />
      <SkipLink />

      <Stage
        as="header"
        className="pointer-events-none fixed inset-x-0 top-3 z-40 flex px-3 sm:px-6 [&>*]:pointer-events-auto"
      >
        <div className="mx-auto flex w-full max-w-6xl justify-between sm:justify-center">
          <GlassBar
            merged={scrolled}
            className="w-full justify-between sm:w-auto"
            groups={[
              <Link
                key="logo"
                to="/"
                className="rounded-full px-2.5"
                aria-label="FightHub, accueil"
              >
                <Logo />
              </Link>,
              roomy && (
                <nav
                  key="nav"
                  aria-label="Navigation principale"
                  className="flex items-center"
                >
                  <Button to="/#jour-de-combat" variant="ghost" size="sm">
                    Jour de combat
                  </Button>
                </nav>
              ),
              user ? (
                <Button
                  key="app"
                  to="/app"
                  variant="secondary"
                  size="sm"
                  icon={LayoutDashboard}
                >
                  Mon espace
                </Button>
              ) : (
                <Button
                  key="login"
                  to="/login"
                  variant="secondary"
                  size="sm"
                  icon={LogIn}
                >
                  Se connecter
                </Button>
              ),
            ].filter(Boolean)}
          />
        </div>
      </Stage>

      <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
        <AnimatedOutlet className="mx-auto w-full max-w-6xl px-4 pt-24 pb-16 sm:px-6 sm:pt-28" />
      </main>

      <footer className="px-4 pb-4 sm:px-6 sm:pb-6">
        <GlassPanel
          animated={false}
          className="mx-auto flex max-w-6xl flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col gap-2">
            <Logo />
            <p className="max-w-sm text-sm text-chalk-muted">
              Tournois de kickboxing, boxe et MMA pour les clubs marocains.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <nav
              aria-label="Liens du pied de page"
              className="flex flex-wrap gap-x-5 gap-y-2 text-sm"
            >
              <Link to="/login" className="text-chalk-muted hover:text-chalk">
                Se connecter
              </Link>
              <Link
                to="/register"
                className="text-chalk-muted hover:text-chalk"
              >
                J’ai un code d’invitation
              </Link>
              {import.meta.env.DEV && (
                <Link
                  to="/design"
                  className="text-chalk-muted hover:text-chalk"
                >
                  Styleguide
                </Link>
              )}
            </nav>
            <HealthPill />
          </div>
        </GlassPanel>
      </footer>
    </div>
  )
}
