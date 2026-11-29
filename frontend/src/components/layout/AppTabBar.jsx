import * as m from 'motion/react-m'
import { AnimatePresence } from 'motion/react'
import { NavLink, useLocation } from 'react-router'
import { useRole } from '../../features/session/useRole'
import { useGlassDrop } from '../../hooks/useGlassDrop'
import { cn } from '../../lib/cn'
import { spring, useMotionPreset } from '../../lib/motion'
import { NAV_BY_ROLE, activeNavItem } from '../../lib/navigation'
import { GlassDrop } from '../liquid/GlassDrop'
import { LiquidGlass } from '../liquid/LiquidGlass'
import { Button } from '../ui/Button'
import { usePageActionSlot } from './pageAction'

/**
 * Phones and tablets (below lg): the floating liquid tab bar at the bottom,
 * with the glass drop on the active tab, and the page's main action as a
 * floating action button beside it (when the page declares one).
 */
export function AppTabBar() {
  const { role } = useRole()
  const { pathname } = useLocation()
  const slot = usePageActionSlot()
  const action = slot?.action
  const { popover } = useMotionPreset()
  const items = NAV_BY_ROLE[role]
  const active = activeNavItem(items, pathname)
  const { containerRef, style } = useGlassDrop(active?.to)

  return (
    <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-end gap-2 lg:hidden">
      <LiquidGlass
        as="nav"
        layout
        transition={spring.morph}
        aria-label="Onglets de l’application"
        className="min-w-0 flex-1 p-1.5"
      >
        <ul ref={containerRef} className="relative flex items-stretch">
          <GlassDrop style={style} />
          {items.map(({ to, short, icon: Icon, end }) => (
            <li key={to} data-drop-key={to} className="min-w-0 flex-1">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'relative flex h-13 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-xs font-medium',
                    'transition-colors duration-(--duration-fast) ease-glass',
                    isActive ? 'text-ink' : 'text-chalk-soft',
                  )
                }
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span className="max-w-full truncate">{short}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </LiquidGlass>

      <AnimatePresence>
        {action && (
          <m.div
            key={action.label}
            variants={popover}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <Button
              size="lg"
              icon={action.icon}
              iconOnly
              label={action.label}
              to={action.to}
              onClick={action.onClick}
              refract
              className="size-16!"
            />
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
