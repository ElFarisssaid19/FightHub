import { Trophy } from 'lucide-react'
import { NotFoundPage } from '../NotFoundPage'
import { PlaceholderPage } from './PlaceholderPage'

export function TournamentsPage() {
  return (
    <PlaceholderPage
      title="Tournois"
      description="Catégories, inscriptions, pesée et tableaux."
      icon={Trophy}
      phase="phase 4"
      emptyTitle="Aucun tournoi"
    />
  )
}

export function AppNotFoundPage() {
  return <NotFoundPage home="/app" />
}
