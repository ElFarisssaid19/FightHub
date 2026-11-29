import * as m from 'motion/react-m'
import { useId } from 'react'
import { cn } from '../../lib/cn'
import { chart } from '../../lib/motion'
import { areaPath, linePath, linearScale, useChartReveal } from './chartUtils'

const W = 120
const H = 36

/**
 * Tiny trend line, no axes. Decorative next to a number unless `label` is set.
 *
 * @param {{ data: number[], label?: string, tone?: 'chalk' | 'red' | 'blue' | 'gold', className?: string }} props
 */
export function Sparkline({ data, label, tone = 'chalk', className }) {
  const id = useId()
  const gradientId = `${id}-fill`
  const clipId = `${id}-clip`
  const { ref, show, reduced } = useChartReveal()
  const max = Math.max(...data)
  const min = Math.min(...data)
  const x = linearScale([0, data.length - 1], [1, W - 1])
  const y = linearScale([min, max], [H - 3, 3])
  const points = data.map((value, i) => [x(i), y(value)])
  const color = {
    chalk: 'var(--color-chalk)',
    red: 'var(--color-corner-red)',
    blue: 'var(--color-corner-blue)',
    gold: 'var(--color-gold)',
  }[tone]

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
      className={cn('h-9 w-full overflow-visible', className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          {/* Draws left to right; pathLength dashing breaks with non-scaling strokes. */}
          <m.rect
            x="-2"
            y="-4"
            height={H + 8}
            initial={reduced ? false : { width: 0 }}
            animate={{ width: show ? W + 4 : 0 }}
            transition={chart.draw}
          />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <path d={areaPath(points, H)} fill={`url(#${gradientId})`} />
        <path
          d={linePath(points)}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  )
}
