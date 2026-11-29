import * as m from 'motion/react-m'
import { useId, useState } from 'react'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { chart } from '../../lib/motion'
import { ChartFrame } from './ChartFrame'
import {
  SERIES_COLORS,
  areaPath,
  linePath,
  linearScale,
  niceTicks,
  useChartReveal,
  useElementWidth,
} from './chartUtils'

const MARGIN = { top: 12, right: 12, bottom: 28, left: 40 }

const colorOf = (series, index) => series.color ?? SERIES_COLORS[index]
const SWEEP_SKEW = 0.42 // tan(~23deg): leading edge of the area sweep

/**
 * Shared engine of LineChart and AreaChart: axes, recessive grid, white lines
 * (a series takes `color` only when the color means something: a corner's red
 * or blue, a winner's gold),
 * optional hatched area, crosshair tooltip on hover, and keyboard inspection
 * (focus the chart, then arrow keys).
 *
 * @param {{
 *   labels: string[],
 *   series: { id: string, label: string, values: number[], color?: string }[],
 *   area?: boolean,
 *   title: string,
 *   summary: string,
 *   height?: number,
 *   formatValue?: (n: number) => string,
 *   actions?: React.ReactNode,
 *   titleHidden?: boolean,
 *   className?: string,
 * }} props
 */
export function CartesianChart({
  labels,
  series,
  area = false,
  title,
  summary,
  height = 220,
  formatValue = (n) => formatNumber(n),
  actions,
  titleHidden,
  className,
}) {
  const id = useId()
  const hatchId = `${id}-hatch`
  const clipId = `${id}-sweep`
  const { ref: revealRef, show, reduced } = useChartReveal()
  const [wrapRef, width] = useElementWidth()
  const [active, setActive] = useState(null)

  const innerW = Math.max(width - MARGIN.left - MARGIN.right, 10)
  const innerH = height - MARGIN.top - MARGIN.bottom
  const max = Math.max(...series.flatMap((s) => s.values))
  const ticks = niceTicks(max)
  const x = linearScale([0, labels.length - 1], [0, innerW])
  const y = linearScale([0, ticks[ticks.length - 1]], [innerH, 0])
  const pointsOf = (values) => values.map((v, i) => [x(i), y(v)])

  // Show at most ~6 x labels so they never collide on phones.
  const labelEvery = Math.ceil(
    labels.length / Math.max(2, Math.floor(innerW / 64)),
  )

  function indexFromPointer(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = event.clientX - rect.left - MARGIN.left
    const index = Math.round((px / innerW) * (labels.length - 1))
    return Math.min(labels.length - 1, Math.max(0, index))
  }

  function onKeyDown(event) {
    const last = labels.length - 1
    const moves = { ArrowRight: 1, ArrowLeft: -1 }
    if (event.key in moves) {
      event.preventDefault()
      setActive((current) =>
        Math.min(last, Math.max(0, (current ?? last) + moves[event.key])),
      )
    } else if (event.key === 'Home') {
      setActive(0)
    } else if (event.key === 'End') {
      setActive(last)
    } else if (event.key === 'Escape') {
      setActive(null)
    }
  }

  const tooltipLeft =
    active === null
      ? 0
      : Math.min(Math.max(MARGIN.left + x(active), 70), width - 70)

  const legend =
    series.length > 1 ? (
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-chalk-muted">
        {series.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-0.5 w-4 rounded-full"
              style={{ backgroundColor: colorOf(s, i) }}
            />
            {s.label}
          </li>
        ))}
      </ul>
    ) : null

  return (
    <ChartFrame
      title={title}
      summary={summary}
      actions={actions}
      titleHidden={titleHidden}
      legend={legend}
      frameRef={revealRef}
      className={className}
    >
      {({ labelledBy }) => (
        <div ref={wrapRef} className="relative w-full">
          <svg
            width={width}
            height={height}
            role="img"
            aria-labelledby={labelledBy}
            tabIndex={0}
            onPointerMove={(event) => setActive(indexFromPointer(event))}
            onPointerLeave={() => setActive(null)}
            onKeyDown={onKeyDown}
            onBlur={() => setActive(null)}
            className="block touch-pan-y overflow-visible rounded-sm"
          >
            <defs>
              <pattern
                id={hatchId}
                width="7"
                height="7"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="7"
                  stroke="var(--color-chalk)"
                  strokeWidth="1.25"
                  strokeOpacity="0.42"
                />
              </pattern>
              <clipPath id={clipId}>
                {/* Diagonal sweep: a skewed rect whose width grows left to right. */}
                <m.rect
                  x={0}
                  y={0}
                  height={innerH}
                  transform={`skewX(${-Math.atan(SWEEP_SKEW) * (180 / Math.PI)})`}
                  initial={reduced ? false : { width: 0 }}
                  animate={{
                    width: show ? innerW + innerH * SWEEP_SKEW + 4 : 0,
                  }}
                  transition={chart.sweep}
                />
              </clipPath>
            </defs>

            <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
              {ticks.map((tick) => (
                <g key={tick}>
                  <line
                    x1={0}
                    x2={innerW}
                    y1={y(tick)}
                    y2={y(tick)}
                    stroke="var(--color-hairline)"
                    strokeDasharray={tick === 0 ? undefined : '2 4'}
                  />
                  <text
                    x={-10}
                    y={y(tick)}
                    dy="0.32em"
                    textAnchor="end"
                    className="fill-chalk-muted text-xs tabular-nums"
                  >
                    {formatValue(tick)}
                  </text>
                </g>
              ))}

              {labels.map((label, i) =>
                i % labelEvery === 0 || i === labels.length - 1 ? (
                  <text
                    key={label}
                    x={x(i)}
                    y={innerH + 20}
                    textAnchor={
                      i === 0
                        ? 'start'
                        : i === labels.length - 1
                          ? 'end'
                          : 'middle'
                    }
                    className="fill-chalk-muted text-xs"
                  >
                    {label}
                  </text>
                ) : null,
              )}

              {area && series[0] && (
                <g clipPath={`url(#${clipId})`}>
                  <path
                    d={areaPath(pointsOf(series[0].values), innerH)}
                    fill={`url(#${hatchId})`}
                  />
                  <path
                    d={areaPath(pointsOf(series[0].values), innerH)}
                    fill="var(--color-chalk)"
                    fillOpacity="0.05"
                  />
                </g>
              )}

              {series.map((s, i) => (
                <m.path
                  key={s.id}
                  d={linePath(pointsOf(s.values))}
                  fill="none"
                  stroke={colorOf(s, i)}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: show ? 1 : 0 }}
                  transition={chart.draw}
                />
              ))}

              {active !== null && (
                <g aria-hidden="true">
                  <line
                    x1={x(active)}
                    x2={x(active)}
                    y1={0}
                    y2={innerH}
                    stroke="var(--color-hairline-strong)"
                  />
                  {series.map((s, i) => (
                    <circle
                      key={s.id}
                      cx={x(active)}
                      cy={y(s.values[active])}
                      r="4.5"
                      fill={colorOf(s, i)}
                      stroke="var(--color-night)"
                      strokeWidth="2"
                    />
                  ))}
                </g>
              )}
            </g>
          </svg>

          {active !== null && (
            <div
              role="status"
              className={cn(
                // Solid, not glass: it sits inside a glass panel (no nested blur).
                'pointer-events-none absolute top-0 z-10 flex -translate-x-1/2 flex-col gap-1 surface-menu rounded-sm! px-3 py-2 text-xs',
              )}
              style={{ left: tooltipLeft }}
            >
              <span className="font-medium text-chalk">{labels[active]}</span>
              {series.map((s, i) => (
                <span
                  key={s.id}
                  className="flex items-center gap-2 text-chalk-muted"
                >
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: colorOf(s, i) }}
                  />
                  {s.label}
                  <span className="ml-auto pl-3 font-medium text-chalk tabular-nums">
                    {formatValue(s.values[active])}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </ChartFrame>
  )
}
