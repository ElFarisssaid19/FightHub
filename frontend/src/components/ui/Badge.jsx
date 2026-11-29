import { cn } from '../../lib/cn'
import {
  BOUT_STATUS,
  REGISTRATION_STATUS,
  TOURNAMENT_STATUS,
} from '../../lib/domain'

/*
 * Badge text is always chalk: colored text does not reach AA on a chip.
 * The tone is carried by the dot (non-text, 3:1 or more on every surface).
 */
const DOTS = {
  neutral: 'bg-chalk-muted',
  bright: 'bg-chalk',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  gold: 'bg-gold',
}

/**
 * Small status pill.
 *
 * @param {{ tone?: keyof typeof DOTS, dot?: boolean, pulse?: boolean, size?: 'sm' | 'md', className?: string, children: React.ReactNode }} props
 */
export function Badge({
  tone = 'neutral',
  dot = true,
  pulse = false,
  size = 'md',
  className,
  children,
}) {
  return (
    <span
      className={cn(
        'glass-chip inline-flex shrink-0 items-center gap-1.5 font-medium whitespace-nowrap text-chalk',
        size === 'sm' ? 'h-6 px-2.5 text-xs' : 'h-7 px-3 text-xs',
        className,
      )}
    >
      {dot && (
        <span aria-hidden="true" className="relative inline-flex size-1.5">
          {pulse && (
            <span
              className={cn(
                'absolute inset-0 animate-ping rounded-full opacity-70 motion-reduce:hidden',
                DOTS[tone],
              )}
            />
          )}
          <span className={cn('relative size-1.5 rounded-full', DOTS[tone])} />
        </span>
      )}
      {children}
    </span>
  )
}

const STATUS_MAPS = {
  tournament: TOURNAMENT_STATUS,
  registration: REGISTRATION_STATUS,
  bout: BOUT_STATUS,
}

/**
 * Badge for a domain status, labels and tones from src/lib/domain.js.
 *
 * @param {{ type: 'tournament' | 'registration' | 'bout', status: string, size?: 'sm' | 'md', className?: string }} props
 */
export function StatusBadge({ type, status, size, className }) {
  const entry = STATUS_MAPS[type]?.[status]
  if (!entry) return null

  return (
    <Badge
      tone={entry.tone}
      pulse={status === 'in_progress'}
      size={size}
      className={className}
    >
      {entry.label}
    </Badge>
  )
}
