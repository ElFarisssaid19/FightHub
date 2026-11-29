import * as m from 'motion/react-m'
import { mergeHandlers, useLiquidSurface } from '../../hooks/useLiquidSurface'
import { cn } from '../../lib/cn'

/**
 * Liquid material for floating controls: the navigation capsule, the tab bar,
 * the floating action button, the hero bout card. Refraction at the edges
 * (Chromium), clear centre, bright rim, pointer specular, stretch toward the
 * pointer and squash on press (`pressable`).
 *
 * Keep few of them on screen: each lens is one SVG filter pass per frame.
 * For dense content use GlassPanel (clear-frosted) instead.
 *
 * @param {{
 *   as?: string,
 *   tint?: 'clear' | 'signal',
 *   shape?: 'pill' | number,
 *   bezel?: number,
 *   depth?: number,
 *   refract?: boolean,
 *   elastic?: boolean,
 *   pressable?: boolean,
 *   className?: string,
 *   style?: object,
 *   ref?: React.Ref<HTMLElement>,
 *   children?: React.ReactNode,
 * } & Record<string, any>} props
 */
export function LiquidGlass({
  as = 'div',
  tint = 'clear',
  shape = 'pill',
  bezel,
  depth,
  refract = true,
  elastic = true,
  pressable = false,
  className,
  style,
  ref,
  children,
  ...props
}) {
  const Component = m[as]
  const {
    ref: surfaceRef,
    style: surfaceStyle,
    handlers,
    lens,
  } = useLiquidSurface({
    shape,
    bezel,
    depth,
    refract,
    elastic,
    pressable,
    ref,
  })

  return (
    <Component
      ref={surfaceRef}
      className={cn(
        'glass-liquid',
        tint === 'signal' && 'glass-signal',
        className,
      )}
      style={{ ...surfaceStyle, ...style }}
      {...mergeHandlers(handlers, props)}
    >
      {children}
      {lens}
    </Component>
  )
}
