import * as m from 'motion/react-m'
import { Link } from 'react-router'
import { mergeHandlers, useLiquidSurface } from '../../hooks/useLiquidSurface'
import { cn } from '../../lib/cn'
import { interaction, useMotionPreset } from '../../lib/motion'
import { Spinner } from './Spinner'

const MotionLink = m.create(Link)

/* primary and secondary are liquid glass; ghost and danger are not. */
const VARIANTS = {
  primary: 'glass-liquid glass-signal text-chalk font-semibold',
  secondary: 'glass-liquid text-chalk font-medium',
  ghost:
    'text-chalk-soft font-medium border border-transparent hover:bg-chalk/10 hover:text-chalk',
  danger:
    'bg-danger text-ink font-semibold shadow-control inset-shadow-rim hover:brightness-110',
}

const LIQUID = new Set(['primary', 'secondary'])

const SIZES = {
  sm: 'h-9 gap-1.5 px-3.5 text-sm',
  md: 'h-11 gap-2 px-5 text-sm',
  lg: 'h-13 gap-2.5 px-7 text-base',
}

const ICON_ONLY_SIZES = { sm: 'size-9', md: 'size-11', lg: 'size-13' }
const ICON_SIZES = { sm: 'size-4', md: 'size-4.5', lg: 'size-5' }

/**
 * Button, or a link styled as one.
 *
 * - `primary`: red-tinted liquid glass, the one main action of a screen.
 * - `secondary`: clear liquid glass. Both stretch toward the pointer and
 *   squash on press.
 * - `refract`: add the lens (edge refraction). Only for buttons that float
 *   directly over the photo (page header, hero, floating action), never
 *   inside a frosted slab.
 * - `to` renders a React Router <Link>, `href` an <a>, otherwise a <button>.
 * - `iconOnly` hides the text: pass `label` (used as aria-label).
 * - `loading` shows a spinner, sets aria-busy and disables the button.
 *
 * @param {{
 *   variant?: 'primary' | 'secondary' | 'ghost' | 'danger',
 *   size?: 'sm' | 'md' | 'lg',
 *   icon?: React.ComponentType<any>,
 *   iconRight?: React.ComponentType<any>,
 *   iconOnly?: boolean,
 *   label?: string,
 *   loading?: boolean,
 *   refract?: boolean,
 *   to?: string,
 *   href?: string,
 * } & Record<string, any>} props
 */
export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  iconOnly = false,
  label,
  loading = false,
  disabled = false,
  refract = false,
  to,
  href,
  type = 'button',
  className,
  children,
  onClick,
  ref,
  ...props
}) {
  const { reduced } = useMotionPreset()
  const isDisabled = disabled || loading
  const liquid = LIQUID.has(variant)
  const surface = useLiquidSurface({
    refract: liquid && refract,
    elastic: liquid && !isDisabled,
    pressable: liquid && !isDisabled,
    specular: liquid,
    ref,
  })

  const classes = cn(
    'relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full whitespace-nowrap select-none',
    'transition-[background-color,border-color,color,filter] duration-(--duration-fast) ease-glass',
    'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    VARIANTS[variant],
    iconOnly ? ICON_ONLY_SIZES[size] : SIZES[size],
    className,
  )

  const content = (
    <>
      {loading ? (
        <Spinner size={size === 'lg' ? 'md' : 'sm'} />
      ) : (
        Icon && <Icon aria-hidden="true" className={ICON_SIZES[size]} />
      )}
      {iconOnly ? (
        <span className="sr-only">{label}</span>
      ) : (
        children && <span>{children}</span>
      )}
      {!iconOnly && IconRight && (
        <IconRight aria-hidden="true" className={ICON_SIZES[size]} />
      )}
      {surface.lens}
    </>
  )

  // Liquid buttons squash through useLiquidSurface; the others compress.
  const motionProps = liquid
    ? { style: surface.style }
    : { whileTap: isDisabled || reduced ? undefined : interaction.press }
  const shared = {
    ref: surface.ref,
    className: classes,
    'aria-busy': loading || undefined,
    ...motionProps,
    ...mergeHandlers(surface.handlers, props),
  }

  if (to || href) {
    const linkProps = {
      ...shared,
      'aria-disabled': isDisabled || undefined,
      onClick: (event) => {
        if (isDisabled) {
          event.preventDefault()
          return
        }
        onClick?.(event)
      },
    }

    return to ? (
      <MotionLink to={to} {...linkProps}>
        {content}
      </MotionLink>
    ) : (
      <m.a href={href} {...linkProps}>
        {content}
      </m.a>
    )
  }

  return (
    <m.button type={type} disabled={isDisabled} onClick={onClick} {...shared}>
      {content}
    </m.button>
  )
}
