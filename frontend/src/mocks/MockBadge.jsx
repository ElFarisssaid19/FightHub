import { FlaskConical } from 'lucide-react'

/**
 * Development only: tells that the Phase 4 screens show simulated data
 * (VITE_API_MOCKS=true). On frost, so the label never sits on the bare photo.
 */
export function MockBadge() {
  return (
    <p
      role="status"
      title="Tournois, catégories, inscriptions et pesée viennent du mock MSW (données en mémoire, remises à zéro au rechargement). Le reste vient de la vraie API."
      className="glass-frost pointer-events-none fixed bottom-24 left-3 z-50 inline-flex h-8 items-center gap-2 rounded-full! px-3 text-xs font-medium text-chalk lg:bottom-4 lg:left-4"
    >
      <FlaskConical aria-hidden="true" className="size-3.5 text-warning" />
      Données simulées
    </p>
  )
}
