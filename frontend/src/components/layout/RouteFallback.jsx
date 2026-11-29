import { Backdrop } from '../backdrop/Backdrop'
import { Spinner } from '../ui/Spinner'

/** Shown while a lazy route chunk loads on first visit. */
export function RouteFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-chalk-muted">
      <Backdrop />
      <Spinner size="lg" label="Chargement…" />
    </div>
  )
}
