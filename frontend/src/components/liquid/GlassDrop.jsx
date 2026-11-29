import * as m from 'motion/react-m'
import { cn } from '../../lib/cn'

/**
 * The white glass drop behind the active item (navigation, tab bar, tabs,
 * SegmentedControl). Positioned and stretched by useGlassDrop().
 *
 * @param {{ style: object, className?: string }} props
 */
export function GlassDrop({ style, className }) {
  return (
    <m.span
      aria-hidden="true"
      style={style}
      className={cn(
        'pointer-events-none absolute top-0 left-0 origin-center glass-drop',
        className,
      )}
    />
  )
}
