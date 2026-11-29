import { useCountUp } from '../../hooks/useCountUp'
import { formatNumber } from '../../lib/format'

/**
 * A number that counts up when it appears. Screen readers get the final
 * value only (the animated digits are aria-hidden).
 *
 * @param {{ value: number, decimals?: number, suffix?: string, className?: string }} props
 */
export function CountUp({ value, decimals = 0, suffix = '', className }) {
  const { ref, textRef, initialText } = useCountUp(value, { decimals })

  return (
    <span ref={ref} className={className}>
      <span ref={textRef} aria-hidden="true" className="tabular-nums">
        {initialText}
      </span>
      {suffix && <span aria-hidden="true">{suffix}</span>}
      <span className="sr-only">
        {formatNumber(value, decimals)}
        {suffix}
      </span>
    </span>
  )
}
