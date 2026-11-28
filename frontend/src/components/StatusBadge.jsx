const VARIANTS = {
  ok: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  error: 'bg-red-50 text-red-700 ring-red-600/20',
  pending: 'bg-zinc-100 text-zinc-600 ring-zinc-500/20',
}

const DOTS = {
  ok: 'bg-emerald-500',
  error: 'bg-red-500',
  pending: 'bg-zinc-400 animate-pulse',
}

/**
 * @param {{ variant: 'ok' | 'error' | 'pending', children: React.ReactNode }} props
 */
export function StatusBadge({ variant, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium ring-1 ring-inset ${VARIANTS[variant]}`}
    >
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${DOTS[variant]}`}
      />
      {children}
    </span>
  )
}
