import { AnimatePresence } from 'motion/react'
import { useLocation, useOutlet } from 'react-router'
import { Stage } from '../motion/Stage'

/**
 * Route outlet with transitions: the old page's panels fade out with a blur,
 * then the new page plays its two-beat entrance. No full-page slide.
 */
export function AnimatedOutlet({ className }) {
  const location = useLocation()
  const outlet = useOutlet()

  return (
    <AnimatePresence mode="wait">
      <Stage key={location.pathname} className={className}>
        {outlet}
      </Stage>
    </AnimatePresence>
  )
}
