import { Building2, TicketCheck, Trophy, Users } from 'lucide-react'
import { NotFoundPage } from '../NotFoundPage'
import { PlaceholderPage } from './PlaceholderPage'

export function ClubsPage() {
  return (
    <PlaceholderPage
      title="Salles"
      description="Les clubs invités et leurs coachs."
      icon={Building2}
      phase="phase 3"
      emptyTitle="Aucune salle pour l’instant"
    />
  )
}

export function InviteCodesPage() {
  return (
    <PlaceholderPage
      title="Codes d’invitation"
      description="Un code par club pour que les coachs créent leur compte."
      icon={TicketCheck}
      phase="phase 2"
      emptyTitle="Aucun code généré"
    />
  )
}

export function FightersPage() {
  return (
    <PlaceholderPage
      title="Mes fighters"
      description="Les fiches des combattants de votre club."
      icon={Users}
      phase="phase 3"
      emptyTitle="Aucun combattant enregistré"
    />
  )
}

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
