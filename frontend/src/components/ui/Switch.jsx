import * as m from 'motion/react-m'
import {
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react'
import { useEffect, useId } from 'react'
import { cn } from '../../lib/cn'
import { drop, spring } from '../../lib/motion'

const TRAVEL = 20 // px between off and on

/**
 * On/off switch (role="switch"). Controlled: pass `checked` and `onChange`.
 * The knob is a glass drop: it stretches while it travels and settles with a
 * spring; on, the track turns into bright white glass.
 *
 * @param {{ checked: boolean, onChange: (checked: boolean) => void, label: React.ReactNode, description?: string, disabled?: boolean, className?: string }} props
 */
export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}) {
  const id = useId()
  const labelId = `switch-${id}-label`
  const descriptionId = description ? `switch-${id}-description` : undefined
  const reduced = Boolean(useReducedMotion())

  const x = useSpring(checked ? TRAVEL : 0, spring.drop)
  const speed = useVelocity(x)
  const scaleX = useTransform(
    speed,
    (v) => 1 + Math.min(Math.abs(v) / drop.speedForMax, 1) * 0.45,
  )
  const scaleY = useTransform(
    speed,
    (v) => 1 - Math.min(Math.abs(v) / drop.speedForMax, 1) * 0.12,
  )

  useEffect(() => {
    if (reduced) x.jump(checked ? TRAVEL : 0)
    else x.set(checked ? TRAVEL : 0)
  }, [checked, reduced, x])

  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <span className="flex flex-col gap-0.5">
        <span id={labelId} className="text-sm text-chalk">
          {label}
        </span>
        {description && (
          <span id={descriptionId} className="text-xs text-chalk-muted">
            {description}
          </span>
        )}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border p-0.5',
          'transition-[background-color,border-color] duration-(--duration-base) ease-glass',
          'disabled:cursor-not-allowed disabled:opacity-50',
          checked
            ? 'border-chalk/80 bg-chalk/85'
            : 'border-hairline-strong bg-night/40 hover:border-chalk-faint',
        )}
      >
        <m.span
          aria-hidden="true"
          style={reduced ? { x } : { x, scaleX, scaleY }}
          className={cn(
            'size-5.5 origin-center rounded-full',
            checked
              ? 'border border-ink/25 bg-chalk/35 shadow-drop'
              : 'glass-drop',
          )}
        />
      </button>
    </div>
  )
}
