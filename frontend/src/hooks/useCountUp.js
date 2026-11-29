import { useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { formatNumber } from '../lib/format'
import { countUp } from '../lib/motion'

/**
 * Count a number up from 0 when it scrolls into view. With reduced motion the
 * final value is shown directly.
 *
 * Returns two refs: `ref` for the element watched for visibility, `textRef`
 * for the element whose text is written frame by frame (no React re-render),
 * plus `initialText` for the first render.
 *
 * @param {number} value
 * @param {{ decimals?: number }} [options]
 */
export function useCountUp(value, { decimals = 0 } = {}) {
  const ref = useRef(null)
  const textRef = useRef(null)
  const reduced = Boolean(useReducedMotion())
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const finalText = formatNumber(value, decimals)

  useEffect(() => {
    const element = textRef.current
    if (!element) return undefined

    if (reduced) {
      element.textContent = finalText
      return undefined
    }
    if (!inView) return undefined

    const durationMs = countUp.duration * 1000
    let start = null
    let frame = requestAnimationFrame(function tick(now) {
      start ??= now
      const progress = Math.min((now - start) / durationMs, 1)
      element.textContent = formatNumber(
        value * countUp.easing(progress),
        decimals,
      )
      if (progress < 1) frame = requestAnimationFrame(tick)
    })

    return () => {
      cancelAnimationFrame(frame)
      element.textContent = finalText
    }
  }, [decimals, finalText, inView, reduced, value])

  return {
    ref,
    textRef,
    initialText: reduced ? finalText : formatNumber(0, decimals),
  }
}
