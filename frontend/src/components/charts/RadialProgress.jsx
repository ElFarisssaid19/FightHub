import * as m from 'motion/react-m'
import { useId } from 'react'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { chart } from '../../lib/motion'
import { CountUp } from '../ui/CountUp'
import { useChartReveal } from './chartUtils'

const SIZES = { sm: 72, md: 112, lg: 148 }

/**
 * Progress toward a total (e.g. fighters weighed in out of registered).
 * Exposed as a meter; the arc sweeps in and the number counts up.
 *
 * @param {{ value: number, max: number, label: string, size?: keyof typeof SIZES, tone?: 'chalk' | 'gold', className?: string }} props
 */
export function RadialProgress({
  value,
  max,
  label,
  size = 'md',
  tone = 'chalk',
  className,
}) {
  const id = useId()
  const { ref, show, reduced } = useChartReveal()
  const px = SIZES[size]
  const stroke = size === 'sm' ? 6 : 10
  const r = (px - stroke) / 2
  const fraction = max ? Math.min(value / max, 1) : 0
  const percent = Math.round(fraction * 100)
  const color = {
    gold: 'var(--color-gold)',
    chalk: 'var(--color-chalk)',
  }[tone]

  return (
    <div
      ref={ref}
      className={cn('inline-flex flex-col items-center gap-2', className)}
    >
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${formatNumber(value)} sur ${formatNumber(max)} (${percent} %)`}
        aria-labelledby={`${id}-label`}
        className="relative"
        style={{ width: px, height: px }}
      >
        <svg
          viewBox={`0 0 ${px} ${px}`}
          aria-hidden="true"
          className="size-full -rotate-90"
        >
          <circle
            cx={px / 2}
            cy={px / 2}
            r={r}
            fill="none"
            stroke="var(--color-hairline)"
            strokeWidth={stroke}
          />
          <m.circle
            cx={px / 2}
            cy={px / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: show ? fraction : 0 }}
            transition={chart.draw}
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center"
        >
          <CountUp
            value={percent}
            suffix=" %"
            className={cn(
              'font-fight text-chalk',
              size === 'sm' ? 'text-lg' : 'text-3xl',
            )}
          />
        </span>
      </div>
      <span id={`${id}-label`} className="text-center text-xs text-chalk-muted">
        {label}
      </span>
    </div>
  )
}
