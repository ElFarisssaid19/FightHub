import {
  Archive,
  ArrowUpRight,
  MapPin,
  Shield,
  Trophy,
  UserPlus,
  Users,
  Venus,
} from 'lucide-react'
import { Link } from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Skeleton } from '../../../components/ui/Skeleton'
import { StatCard } from '../../../components/ui/StatCard'
import { useMyClubStats } from '../../../features/clubs/useClubs'
import { cn } from '../../../lib/cn'
import { firstName } from '../../../lib/format'

function cellBorders(index) {
  return cn(
    'border-hairline',
    index % 2 === 0 && 'border-r',
    index < 2 && 'border-b xl:border-b-0',
    (index === 1 || index === 2) && 'xl:border-r',
  )
}

/** Coach dashboard: their club, real figures and shortcuts. */
export function CoachDashboard({ user }) {
  const club = user?.club
  const stats = useMyClubStats()
  const data = stats.data
  const count = (list, value) =>
    list?.find((entry) => entry.value === value)?.count ?? 0

  const figures = data
    ? [
        {
          id: 'active',
          label: 'Fighters actifs',
          value: data.active,
          icon: Users,
          to: '/app/fighters',
        },
        {
          id: 'female',
          label: 'Féminines',
          value: count(data.by_sex, 'female'),
          icon: Venus,
          to: '/app/fighters?sex=female',
        },
        {
          id: 'beginners',
          label: 'Débutants',
          value: count(data.by_level, 'beginner'),
          icon: Shield,
          to: '/app/fighters?level=beginner',
        },
        {
          id: 'archived',
          label: 'Archivés',
          value: data.archived,
          icon: Archive,
          to: '/app/fighters?archived=only',
        },
      ]
    : []

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        description={`Bienvenue, ${firstName(user?.name)}. Préparez votre équipe pour les prochains tournois.`}
        primaryAction={{
          label: 'Ajouter un fighter',
          icon: UserPlus,
          to: '/app/fighters/nouveau',
        }}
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
        <Reveal className="flex flex-wrap items-center gap-2">
          <Badge tone="bright">{user?.role_label ?? 'Coach'}</Badge>
          <Button variant="secondary" size="sm" to="/app/ma-salle">
            Ma salle
          </Button>
        </Reveal>
      </GlassPanel>

      {stats.isPending && (
        <GlassPanel
          aria-busy="true"
          className="grid grid-cols-2 overflow-hidden xl:grid-cols-4"
        >
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className={cn('flex flex-col gap-5 p-5', cellBorders(index))}
            >
              <Skeleton className="w-24" />
              <Skeleton className="h-12 w-16" />
            </div>
          ))}
        </GlassPanel>
      )}

      {data && (
        <GlassPanel
          as="section"
          aria-label="Chiffres de votre club"
          className="grid grid-cols-2 overflow-hidden xl:grid-cols-4"
        >
          {figures.map(({ id, to, ...figure }, index) => (
            <Link
              key={id}
              to={to}
              aria-label={`${figure.label} : ${figure.value}, voir la liste`}
              className={cn(
                'block transition-colors duration-(--duration-fast) hover:bg-chalk/5',
                cellBorders(index),
              )}
            >
              <StatCard level={0} {...figure} />
            </Link>
          ))}
        </GlassPanel>
      )}

      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-2">
        <GlassPanel
          as="section"
          aria-labelledby="mes-fighters"
          className="flex flex-col gap-4 p-5 sm:p-6"
        >
          <Reveal className="flex flex-col gap-2">
            <h2 id="mes-fighters" className="text-lg text-chalk">
              Mes fighters
            </h2>
            <p className="text-sm text-chalk-muted">
              {data && data.active === 0
                ? 'Aucun combattant pour l’instant. Créez leurs fiches une fois : elles les suivent d’un tournoi à l’autre.'
                : 'Mettez à jour les poids avant chaque tournoi : la pesée officielle compare au poids déclaré.'}
            </p>
          </Reveal>
          <Reveal className="mt-auto flex flex-col gap-2 sm:flex-row">
            <Button
              variant="secondary"
              icon={UserPlus}
              to="/app/fighters/nouveau"
            >
              Ajouter un fighter
            </Button>
            <Button variant="ghost" icon={ArrowUpRight} to="/app/fighters">
              Voir la liste
            </Button>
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
