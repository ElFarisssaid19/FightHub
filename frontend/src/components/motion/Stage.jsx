import * as m from 'motion/react-m'
import { pageTransition, useMotionPreset } from '../../lib/motion'

/**
 * Root of a page-load sequence. It orchestrates only: its GlassPanel children
 * materialize one after the other, then their Reveal children come into focus.
 * It never animates its own opacity or filter (that would break backdrop-filter
 * on the panels inside).
 *
 * Remount it (change its `key`) to replay the sequence.
 */
export function Stage({ as = 'div', children, ...props }) {
  const { stage } = useMotionPreset()
  const Component = m[as]

  return (
    <Component variants={stage} {...pageTransition} {...props}>
      {children}
    </Component>
  )
}
