import { Bell, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, ScrollRestoration } from 'react-router'
import { useCurrentUser } from '../../features/auth/useAuth'
import { useScrolled } from '../../hooks/useScrolled'
import { Backdrop } from '../backdrop/Backdrop'
import { Logo } from '../brand/Logo'
import { Stage } from '../motion/Stage'
import { Button } from '../ui/Button'
import { useToast } from '../ui/useToast'
import { AnimatedOutlet } from './AnimatedOutlet'
import { AppNav } from './AppNav'
import { AppTabBar } from './AppTabBar'
import { GlassBar } from './GlassBar'
import { PageActionContext } from './pageAction'
import { SkipLink } from './SkipLink'
import { UserMenu } from './UserMenu'

/**
 * Authenticated area. No sidebar: content scrolls under floating liquid
 * glass.
 * - lg and up: three drops at the top (logo, navigation, actions) that melt
 *   into one capsule once the page scrolls.
 * - below lg: logo and account drops at the top, the liquid tab bar and the
 *   page's floating action at the bottom.
 */
export function AppLayout() {
  const user = useCurrentUser()
  const role = user?.role
  const { toast } = useToast()
  const scrolled = useScrolled()
  const [action, setAction] = useState(null)
  const pageAction = useMemo(() => ({ action, setAction }), [action])

  const search = () =>
    toast({
      title: 'Recherche bientôt disponible',
      description: 'Elle arrive avec les fiches combattants (phase 3).',
    })

  const logo = (
    <Link
      to="/app"
      className="rounded-full px-2.5"
      aria-label="FightHub, tableau de bord"
    >
      <Logo />
    </Link>
  )

  return (
    <PageActionContext value={pageAction}>
      <div className="min-h-dvh">
        <ScrollRestoration />
        <Backdrop />
        <SkipLink />

        <Stage
          as="header"
          className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3 sm:px-6 [&>*]:pointer-events-auto"
        >
          <div className="hidden lg:block">
            <GlassBar
              merged={scrolled}
              groups={[
                logo,
                <AppNav key="nav" role={role} />,
                <div key="actions" className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    icon={Search}
                    iconOnly
                    label="Rechercher"
                    onClick={search}
                  />
                  <Button
                    variant="ghost"
                    icon={Bell}
                    iconOnly
                    label="Notifications"
                    onClick={() => toast({ title: 'Aucune notification' })}
                  />
                  <UserMenu />
                </div>,
              ]}
            />
          </div>
          <div className="flex w-full items-center justify-between lg:hidden">
            <GlassBar groups={[logo]} />
            <GlassBar groups={[<UserMenu key="account" compact />]} />
          </div>
        </Stage>

        <main
          id="contenu"
          tabIndex={-1}
          className="px-4 pt-24 pb-32 outline-none sm:px-6 lg:pt-28 lg:pb-16"
        >
          <AnimatedOutlet className="mx-auto flex w-full max-w-6xl flex-col gap-5 sm:gap-6" />
        </main>

        <AppTabBar role={role} />
      </div>
    </PageActionContext>
  )
}
