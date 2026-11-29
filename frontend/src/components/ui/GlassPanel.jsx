import * as m from 'motion/react-m'
import { useLiquidSurface } from '../../hooks/useLiquidSurface'
import { cn } from '../../lib/cn'
import { interaction, useMotionPreset } from '../../lib/motion'
import { LiquidGlass } from '../liquid/LiquidGlass'

const LEVELS = {
  1: 'glass-frost',
  2: 'glass-inset',
  3: 'glass-chip',
}

/**
 * Content surface of FightHub.
 *
 * - material "frost" (default): clear-frosted, for dense content.
 *   level 1: a slab over the photo (blurs the backdrop);
 *   level 2: a card nested inside a slab (no extra blur);
 *   level 3: a chip-like surface (no extra blur).
 * - material "liquid": the liquid material (see LiquidGlass), for the rare
 *   floating hero surface. Pass `shape` (radius in px) for non-capsules.
 *
 * Inside a <Stage>, panels materialize in sequence (`animated`, on by default).
 * `interactive` adds the hover lift, press and the pointer specular on the rim.
 */
export function GlassPanel({
  level = 1,
  material = 'frost',
  as = 'div',
  animated = true,
  interactive = false,
  shape,
  className,
  children,
  ...props
}) {
  const { panel, reduced } = useMotionPreset()
  const surface = useLiquidSurface({
    refract: false,
    elastic: false,
    specular: interactive && material === 'frost',
  })

  if (material === 'liquid') {
    return (
      <LiquidGlass
        as={as}
        shape={shape ?? 36}
        variants={animated ? panel : undefined}
        pressable={interactive}
        className={className}
        {...props}
      >
        {children}
      </LiquidGlass>
    )
  }

  const Component = m[as]

  return (
    <Component
      ref={interactive ? surface.ref : undefined}
      variants={animated ? panel : undefined}
      whileHover={interactive && !reduced ? interaction.lift : undefined}
      whileTap={interactive && !reduced ? interaction.pressCard : undefined}
      className={cn(
        LEVELS[level],
        interactive &&
          'transition-shadow duration-(--duration-base) hover:shadow-float',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  )
}
