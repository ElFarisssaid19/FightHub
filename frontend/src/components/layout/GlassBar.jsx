import * as m from 'motion/react-m'
import { AnimatePresence } from 'motion/react'
import { useId } from 'react'
import { cn } from '../../lib/cn'
import { spring } from '../../lib/motion'
import { LiquidGlass } from '../liquid/LiquidGlass'

/**
 * Floating liquid bar made of separate glass drops (iOS 26 style): logo,
 * navigation, actions. At the top of the page each group is its own drop;
 * once `merged` (the page scrolled), the middle drop grows over its
 * neighbours and they melt into one capsule (shared `layoutId` morph). The
 * reverse happens when scrolling back up. Reduced motion: no morph, the
 * shapes simply switch.
 *
 * The glass sits BEHIND the content as a sibling, so controls inside the bar
 * are not inside a backdrop root (menus opened from it keep their blur).
 *
 * @param {{ groups: React.ReactNode[], merged?: boolean, className?: string, label?: string }} props
 */
export function GlassBar({ groups, merged = false, className }) {
  const id = useId()
  const middle = Math.floor(groups.length / 2)

  return (
    <div
      className={cn(
        'relative flex items-center',
        !merged && 'gap-2',
        className,
      )}
    >
      {merged && (
        <LiquidGlass
          layoutId={`${id}-${middle}`}
          transition={spring.morph}
          elastic={false}
          className="absolute inset-0"
        />
      )}
      {groups.map((group, index) => (
        <m.div
          key={index}
          layout="position"
          transition={spring.morph}
          className="relative flex h-14 items-center px-1.5"
        >
          <AnimatePresence initial={false}>
            {!merged && (
              <LiquidGlass
                key="glass"
                layoutId={`${id}-${index}`}
                transition={spring.morph}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0"
              />
            )}
          </AnimatePresence>
          <div className="relative flex items-center">{group}</div>
        </m.div>
      ))}
    </div>
  )
}
