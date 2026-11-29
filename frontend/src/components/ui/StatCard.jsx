import { TrendingDown, TrendingUp } from 'lucide-react'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { Sparkline } from '../charts/Sparkline'
import { Reveal } from '../motion/Reveal'
import { CountUp } from './CountUp'
import { GlassPanel } from './GlassPanel'

/**
 * Key figure in a glass panel: label, big number (counts up), optional unit,
 * change and sparkline.
 *
 * @param {{
 *   label: string,
 *   value: number,
 *   decimals?: number,
 *   unit?: string,
 *   delta?: { value: number, label: string },
 *   trend?: number[],
 *   icon?: React.ComponentType<any>,
 *   level?: 1 | 2,
 *   className?: string,
 * }} props
 */
export function StatCard({
  label,
  value,
  decimals = 0,
  unit,
  delta,
  trend,
  icon: Icon,
  level = 1,
  className,
}) {
  const up = delta && delta.value >= 0
  const DeltaIcon = up ? TrendingUp : TrendingDown

  return (
    <GlassPanel
      level={level}
      className={cn(
        'flex flex-col gap-4 p-5',
        level === 2 && 'rounded-sm',
        className,
      )}
    >
      <Reveal className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-chalk-muted">{label}</h3>
        {Icon && (
          <span className="glass-chip inline-flex size-8 items-center justify-center">
            <Icon aria-hidden="true" className="size-4 text-chalk-muted" />
          </span>
        )}
      </Reveal>
      <Reveal className="flex items-end justify-between gap-4">
        <p className="flex items-baseline gap-1.5">
          <CountUp
            value={value}
            decimals={decimals}
            className="font-fight text-5xl text-chalk"
          />
          {unit && <span className="text-sm text-chalk-muted">{unit}</span>}
        </p>
        {trend && <Sparkline data={trend} className="mb-1 max-w-24" />}
      </Reveal>
      {delta && (
        <Reveal
          as="p"
          className="flex items-center gap-1.5 text-xs text-chalk-muted"
        >
          <DeltaIcon
            aria-hidden="true"
            className={cn('size-3.5', up ? 'text-success' : 'text-danger')}
          />
          <span
            className={cn(
              'font-medium',
              up ? 'text-success-text' : 'text-danger-text',
            )}
          >
            {up ? '+' : '−'}
            {formatNumber(Math.abs(delta.value))}
          </span>
          {delta.label}
        </Reveal>
      )}
    </GlassPanel>
  )
}
