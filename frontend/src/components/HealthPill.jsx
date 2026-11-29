import { useHealth } from '../features/health/useHealth'
import { cn } from '../lib/cn'

const timeFormatter = new Intl.DateTimeFormat('fr-MA', {
  timeStyle: 'short',
  timeZone: 'Africa/Casablanca',
})

/**
 * Discreet API + database status (the existing /api/health check).
 */
export function HealthPill({ className }) {
  const { data, isPending, isError, refetch, isFetching } = useHealth()

  let state = {
    tone: 'bg-chalk-muted animate-pulse',
    text: 'Vérification du système…',
  }
  if (isError) {
    state = { tone: 'bg-danger', text: 'API injoignable' }
  } else if (!isPending) {
    state =
      data.database === 'ok'
        ? { tone: 'bg-success', text: 'API et base de données opérationnelles' }
        : { tone: 'bg-warning', text: 'Base de données indisponible' }
  }

  const checkedAt = data?.time
    ? `Dernière vérification à ${timeFormatter.format(new Date(data.time))}`
    : undefined

  return (
    <button
      type="button"
      onClick={() => refetch()}
      disabled={isFetching}
      title={
        checkedAt ? `${checkedAt}. Cliquer pour actualiser.` : 'Actualiser'
      }
      className={cn(
        'glass-chip inline-flex h-8 cursor-pointer items-center gap-2 glass-hover px-3 text-xs text-chalk-soft disabled:cursor-wait',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-1.5 rounded-full', state.tone)}
      />
      <span role="status">{state.text}</span>
      <span className="sr-only">. Actualiser l’état du système</span>
    </button>
  )
}
