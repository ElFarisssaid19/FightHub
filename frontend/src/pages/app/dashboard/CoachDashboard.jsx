import { MapPin, Trophy, Users } from 'lucide-react'
import { Reveal } from '../../../components/motion/Reveal'
import { Badge } from '../../../components/ui/Badge'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { PageHeader } from '../../../components/ui/PageHeader'
import { firstName } from '../../../lib/format'

/** Coach dashboard: their club, and what comes in the next phases. */
export function CoachDashboard({ user }) {
  const club = user?.club

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        description={`Bienvenue, ${firstName(user?.name)}. Préparez votre équipe pour les prochains tournois.`}
      />

      <GlassPanel
        as="section"
        aria-labelledby="mon-club"
        className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-8"
      >
        <Reveal className="flex min-w-0 flex-col gap-3">
          <h2 id="mon-club" className="text-sm font-medium text-chalk-muted">
            Votre club
          </h2>
          <p className="font-fight text-4xl break-words text-chalk sm:text-5xl">
            {club?.name ?? 'Club non renseigné'}
          </p>
          {club?.city && (
            <p className="flex items-center gap-1.5 text-sm text-chalk-muted">
              <MapPin aria-hidden="true" className="size-4" />
              {club.city}
            </p>
          )}
        </Reveal>
        <Reveal>
          <Badge tone="bright">{user?.role_label ?? 'Coach'}</Badge>
        </Reveal>
      </GlassPanel>

      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-2">
        <GlassPanel as="section" aria-label="Mes fighters">
          <Reveal>
            <EmptyState
              icon={Users}
              title="Vos combattants arrivent bientôt"
              description="À la phase 3, vous créerez ici les fiches de vos combattants : âge, poids, niveau et palmarès."
            />
          </Reveal>
        </GlassPanel>
        <GlassPanel as="section" aria-label="Tournois">
          <Reveal>
            <EmptyState
              icon={Trophy}
              title="Aucun tournoi ouvert pour l’instant"
              description="À la phase 4, vous inscrirez vos combattants aux tournois de l’organisateur depuis cet écran."
            />
          </Reveal>
        </GlassPanel>
      </div>
    </>
  )
}
