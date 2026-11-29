import { NavLink, useLocation } from 'react-router'
import { useGlassDrop } from '../../hooks/useGlassDrop'
import { cn } from '../../lib/cn'
import { NAV_BY_ROLE, activeNavItem } from '../../lib/navigation'
import { GlassDrop } from '../liquid/GlassDrop'

/**
 * Role-aware navigation of the desktop capsule. The active item sits on the
 * white glass drop, which slides and stretches from one item to the next.
 *
 * @param {{ role: 'super_admin' | 'coach', className?: string }} props
 */
export function AppNav({ role, className }) {
  const { pathname } = useLocation()
  const items = NAV_BY_ROLE[role] ?? []
  const active = activeNavItem(items, pathname)
  const { containerRef, style } = useGlassDrop(active?.to)

  return (
    <nav aria-label="Navigation de l’application" className={className}>
      <ul ref={containerRef} className="relative flex items-center gap-0.5">
        <GlassDrop style={style} />
        {items.map(({ to, label, icon: Icon, end }) => (
          <li key={to} data-drop-key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap',
                  'transition-colors duration-(--duration-fast) ease-glass',
                  isActive ? 'text-ink' : 'text-chalk-soft hover:text-chalk',
                )
              }
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
