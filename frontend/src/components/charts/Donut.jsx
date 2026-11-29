import * as m from 'motion/react-m'
import { formatNumber } from '../../lib/format'
import { chart } from '../../lib/motion'
import { CountUp } from '../ui/CountUp'
import { ChartFrame } from './ChartFrame'
import { SERIES_COLORS, useChartReveal } from './chartUtils'

const SIZE = 160
const STROKE = 16
const R = (SIZE - STROKE) / 2
const C = 2 * Math.PI * R
const GAP = 3 // px of glass between segments

/**
 * Share of a whole, three segments at most (fold the rest into "Autres").
 * Segments sweep in one after the other; the legend carries every value, so
 * identity never relies on color alone.
 *
 * Segments are white and greys; pass `color` on a segment only when the color
 * means something (red corner, blue corner, gold for winners).
 *
 * @param {{ segments: { id: string, label: string, value: number, color?: string }[], title: string, summary: string, centerLabel?: string, actions?: React.ReactNode, className?: string }} props
 */
export function Donut({
  segments,
  title,
  summary,
  centerLabel,
  actions,
  className,
}) {
  const { ref, show, reduced } = useChartReveal()
  const total = segments.reduce((sum, s) => sum + s.value, 0)

  const fractions = segments.map((s) => (total ? s.value / total : 0))
  const arcs = segments.map((segment, index) => ({
    ...segment,
    index,
    color: segment.color ?? SERIES_COLORS[index],
    fraction: fractions[index],
    start: fractions.slice(0, index).reduce((sum, f) => sum + f, 0),
  }))

  const legend = (
    <ul className="flex flex-col gap-2 text-sm">
      {arcs.map((arc) => (
        <li key={arc.id} className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full"
            style={{ backgroundColor: arc.color }}
          />
          <span className="text-chalk-muted">{arc.label}</span>
          <span className="ml-auto font-medium text-chalk tabular-nums">
            {formatNumber(arc.value)}
          </span>
          <span className="w-10 text-right text-xs text-chalk-muted tabular-nums">
            {formatNumber(arc.fraction * 100)} %
          </span>
        </li>
      ))}
    </ul>
  )

  return (
    <ChartFrame
      title={title}
      summary={summary}
      actions={actions}
      legend={legend}
      frameRef={ref}
      className={className}
    >
      {({ labelledBy }) => (
        <div className="relative mx-auto aspect-square w-full max-w-44">
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            role="img"
            aria-labelledby={labelledBy}
            className="size-full -rotate-90"
          >
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              stroke="var(--color-hairline)"
              strokeWidth={STROKE}
            />
            {arcs.map((arc) => {
              const length = Math.max(arc.fraction * C - GAP, 0)
              return (
                <g
                  key={arc.id}
                  transform={`rotate(${arc.start * 360} ${SIZE / 2} ${SIZE / 2})`}
                >
                  <m.circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={R}
                    fill="none"
                    stroke={arc.color}
                    strokeWidth={STROKE}
                    strokeLinecap="butt"
                    initial={reduced ? false : { strokeDasharray: `0 ${C}` }}
                    animate={{
                      strokeDasharray: show ? `${length} ${C}` : `0 ${C}`,
                    }}
                    transition={chart.segment(arc.index)}
                  />
                </g>
              )
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <CountUp value={total} className="font-fight text-4xl text-chalk" />
            {centerLabel && (
              <span className="text-xs text-chalk-muted">{centerLabel}</span>
            )}
          </div>
        </div>
      )}
    </ChartFrame>
  )
}
