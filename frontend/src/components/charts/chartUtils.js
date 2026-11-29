import { useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

/**
 * Series colors in fixed order (never cycled): white, then two greys. Red,
 * blue and gold are not series colors: they mark a corner or a winner, passed
 * explicitly where the data means it (see Donut `colors`).
 */
export const SERIES_COLORS = [
  'var(--color-series-1)',
  'var(--color-series-2)',
  'var(--color-series-3)',
]

/** Linear scale from a domain to a range. */
export function linearScale([d0, d1], [r0, r1]) {
  const span = d1 - d0 || 1
  return (value) => r0 + ((value - d0) / span) * (r1 - r0)
}

/** Round the max up to a "nice" value and return evenly spaced ticks. */
export function niceTicks(max, count = 4) {
  if (max <= 0) return [0, 1]
  const rawStep = max / count
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  const step =
    [1, 2, 2.5, 5, 10].find((m) => m * magnitude >= rawStep) * magnitude
  const top = Math.ceil(max / step) * step

  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
}

/** SVG path through points: [[x, y], ...]. */
export function linePath(points) {
  return points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ')
}

/** Closed area path down to the baseline. */
export function areaPath(points, baseline) {
  if (points.length === 0) return ''
  const first = points[0]
  const last = points[points.length - 1]
  return `${linePath(points)} L${last[0].toFixed(2)},${baseline} L${first[0].toFixed(2)},${baseline} Z`
}

/** Width of an element, tracked with ResizeObserver (fallback for tests). */
export function useElementWidth(fallback = 640) {
  const ref = useRef(null)
  const [width, setWidth] = useState(fallback)

  useEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return undefined

    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width)
      if (next > 0) setWidth(next)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, width]
}

/**
 * Whether a chart should draw now, and whether it should skip the drawing
 * (reduced motion: final state shown directly).
 */
export function useChartReveal() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, amount: 0.35 })
  const reduced = Boolean(useReducedMotion())

  return { ref, show: reduced || inView, reduced }
}
