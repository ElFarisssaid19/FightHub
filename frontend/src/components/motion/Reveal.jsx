import * as m from 'motion/react-m'
import { useMotionPreset } from '../../lib/motion'

/**
 * Content that comes into focus (blur to sharp, short upward slide) once its
 * parent GlassPanel has materialized. Outside a Stage it renders statically.
 */
export function Reveal({ as = 'div', children, ...props }) {
  const { content } = useMotionPreset()
  const Component = m[as]

  return (
    <Component variants={content} {...props}>
      {children}
    </Component>
  )
}
