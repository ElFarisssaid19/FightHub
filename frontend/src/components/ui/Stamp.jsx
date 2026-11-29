import { cn } from '../../lib/cn'

/* Stamps sit on clear-frosted slabs or insets only, where these tones reach AA. */
const TONES = {
  neutral: 'text-chalk border-chalk/70',
  bright: 'text-chalk border-chalk/80',
  gold: 'text-gold border-gold/80',
  success: 'text-success-text border-success-text/80',
  warning: 'text-warning-text border-warning-text/80',
  danger: 'text-danger-text border-danger-text/80',
  info: 'text-info-text border-info-text/80',
}

/**
 * Ink-stamp label in the fight face: bout method (KO, Décision), "Finale",
 * "Exempt", "Hors poids"... Slightly tilted unless `straight`.
 *
 * @param {{ tone?: keyof typeof TONES, size?: 'sm' | 'md' | 'lg', straight?: boolean, className?: string, children: React.ReactNode }} props
 */
export function Stamp({
  tone = 'neutral',
  size = 'md',
  straight = false,
  className,
  children,
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-xs border-2 font-fight leading-none whitespace-nowrap',
        size === 'sm' && 'px-1.5 py-0.5 text-xs',
        size === 'md' && 'px-2 py-1 text-sm',
        size === 'lg' && 'px-3 py-1.5 text-lg',
        !straight && '-rotate-3',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
