import {
  Building2,
  LayoutDashboard,
  Shield,
  TicketCheck,
  Trophy,
  Users,
} from 'lucide-react'

const dashboard = {
  to: '/app',
  label: 'Tableau de bord',
  short: 'Accueil',
  icon: LayoutDashboard,
  end: true,
}
const tournaments = {
  to: '/app/tournois',
  label: 'Tournois',
  short: 'Tournois',
  icon: Trophy,
}

/**
 * App navigation per role (Tournois is a placeholder until phase 4).
 * `label` for the desktop capsule, `short` for the mobile tab bar.
 */
export const NAV_BY_ROLE = {
  super_admin: [
    dashboard,
    { to: '/app/salles', label: 'Salles', short: 'Salles', icon: Building2 },
    { to: '/app/fighters', label: 'Fighters', short: 'Fighters', icon: Users },
    {
      to: '/app/codes',
      label: 'Codes d’invitation',
      short: 'Codes',
      icon: TicketCheck,
    },
    tournaments,
  ],
  coach: [
    dashboard,
    {
      to: '/app/fighters',
      label: 'Mes fighters',
      short: 'Fighters',
      icon: Users,
    },
    { to: '/app/ma-salle', label: 'Ma salle', short: 'Ma salle', icon: Shield },
    tournaments,
  ],
}

/** The item matching `pathname` (exact for `end` items, prefix otherwise). */
export function activeNavItem(items, pathname) {
  return items.find(({ to, end }) =>
    end ? pathname === to || pathname === `${to}/` : pathname.startsWith(to),
  )
}
