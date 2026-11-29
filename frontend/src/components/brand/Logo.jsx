import { cn } from '../../lib/cn'

/**
 * The FightHub mark, restored from the first version of the project
 * (Phase 0, public/favicon.svg): a rounded red square with a white "F" and a
 * dot. Same geometry; only the red follows the palette (`signal`).
 */
export function LogoMark({ className }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn('size-7 shrink-0', className)}
    >
      <rect width="32" height="32" rx="7" fill="var(--color-signal)" />
      <path fill="var(--color-chalk)" d="M9 8h12v3.5h-8V15h7v3.5h-7V24H9z" />
      <circle cx="23.5" cy="22" r="2.5" fill="var(--color-chalk)" />
    </svg>
  )
}

/**
 * Mark + wordmark "FightHub" in bold sans (as in the first version).
 * Accessible name "FightHub".
 *
 * @param {{ className?: string, compact?: boolean }} props
 */
export function Logo({ className, compact = false }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-lg font-bold tracking-tight text-chalk',
        className,
      )}
    >
      <LogoMark />
      {compact ? (
        <span className="sr-only">FightHub</span>
      ) : (
        <span>FightHub</span>
      )}
    </span>
  )
}
