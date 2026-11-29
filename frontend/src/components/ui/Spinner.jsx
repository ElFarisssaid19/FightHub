import { cn } from '../../lib/cn'

const SIZES = { sm: 'size-4', md: 'size-5', lg: 'size-8' }

/**
 * Loading indicator. With a `label` it is announced (role="status");
 * without one it is decorative (inside a button that is already aria-busy).
 */
export function Spinner({ size = 'md', label, className }) {
  const svg = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('animate-spin', SIZES[size], className)}
    >
      <circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2.5"
      />
      <path
        d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )

  if (!label) return svg

  return (
    <span role="status" className="inline-flex items-center gap-2">
      {svg}
      <span className="sr-only">{label}</span>
    </span>
  )
}
