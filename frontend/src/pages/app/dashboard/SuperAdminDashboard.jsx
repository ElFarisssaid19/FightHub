import {
  Building2,
  Dumbbell,
  RefreshCw,
  TicketCheck,
  TicketPlus,
  Trophy,
  Users,
} from 'lucide-react'
import { Link } from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { StatusBadge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Skeleton } from '../../../components/ui/Skeleton'
import { Spinner } from '../../../components/ui/Spinner'
import { StatCard } from '../../../components/ui/StatCard'
import { useAdminStats } from '../../../features/admin/useAdminStats'
import { cn } from '../../../lib/cn'
import { firstName, formatNumber } from '../../../lib/format'

/** Strip cell borders: 2 columns on phones, 4 from xl (hairlines, no cards). */
function cellBorders(index) {
  return cn(
    'border-hairline',
    index % 2 === 0 && 'border-r',
    index < 2 && 'border-b xl:border-b-0',
    (index === 1 || index === 2) && 'xl:border-r',
  )
}

function FiguresSkeleton() {
  return (
    <GlassPanel
      aria-busy="true"
      className="grid grid-cols-2 overflow-hidden xl:grid-cols-4"
    >
      <span className="sr-only">
        <Spinner label="Chargement des chiffres…" />
      </span>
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
  )
}

/** Tournaments per status, every status listed (zero included). */
function TournamentsByStatus({ tournaments }) {
  return (
    <GlassPanel
      as="section"
      aria-labelledby="tournois-par-statut"
      className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-2"
    >
      <Reveal className="flex items-baseline justify-between gap-3">
        <h2 id="tournois-par-statut" className="text-lg text-chalk">
          Tournois par statut
        </h2>
        <p className="text-sm text-chalk-muted tabular-nums">
          {formatNumber(tournaments.total)}{' '}
          {tournaments.total > 1 ? 'tournois' : 'tournoi'}
        </p>
      </Reveal>
      {tournaments.total === 0 ? (
        <Reveal>
          <EmptyState
            icon={Trophy}
            title="Aucun tournoi"
            description="La création des tournois arrive à la phase 4."
          />
        </Reveal>
      ) : (
        <Reveal as="ul" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {tournaments.by_status.map(({ status, label, count }) => (
            <li
              key={status}
              className="glass-inset flex items-center justify-between gap-3 px-4 py-3"
            >
              <StatusBadge type="tournament" status={status} size="sm" />
              <span
                className={cn(
                  'font-fight text-2xl tabular-nums',
                  count === 0 ? 'text-chalk-muted' : 'text-chalk',
                )}
              >
                <span className="sr-only">{label} : </span>
                {formatNumber(count)}
              </span>
            </li>
          ))}
        </Reveal>
      )}
    </GlassPanel>
  )
}

/** Organizer dashboard: real figures from /api/admin/stats. */
export function SuperAdminDashboard({ user }) {
  const stats = useAdminStats()
  const data = stats.data

  const figures = data
    ? [
        {
          id: 'clubs',
          label: 'Clubs',
          value: data.clubs,
          icon: Building2,
          to: '/app/salles',
        },
        {
          id: 'coaches',
          label: 'Coachs',
          value: data.coaches,
          icon: Users,
          to: '/app/salles',
        },
        {
          id: 'fighters',
          label: 'Combattants',
          value: data.fighters,
          icon: Dumbbell,
          to: '/app/fighters',
        },
        {
          id: 'codes',
          label: 'Codes disponibles',
          value: data.usable_invite_codes,
          icon: TicketCheck,
          to: '/app/codes',
        },
      ]
    : []

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        description={`Bonjour ${firstName(user?.name)}. Les clubs, les coachs et les codes d’invitation en un coup d’œil.`}
        primaryAction={{
          label: 'Générer des codes',
          icon: TicketPlus,
          to: '/app/codes?nouveau=1',
        }}
      />

      {stats.isPending && <FiguresSkeleton />}

      {stats.isError && (
        <GlassPanel>
          <EmptyState
            icon={RefreshCw}
            title="Chiffres indisponibles"
            description="Le serveur n’a pas répondu. Réessayez dans un instant."
            action={
              <Button
                variant="secondary"
                loading={stats.isFetching}
                onClick={() => stats.refetch()}
              >
                Réessayer
              </Button>
            }
          />
        </GlassPanel>
      )}

      {data && (
        <>
          <GlassPanel
            as="section"
            aria-label="Chiffres clés"
            className="grid grid-cols-2 overflow-hidden xl:grid-cols-4"
          >
            {figures.map(({ id, to, ...figure }, index) => (
              <Link
                key={id}
                to={to}
                aria-label={`${figure.label} : ${figure.value}, voir le détail`}
                className={cn(
                  'block transition-colors duration-(--duration-fast) hover:bg-chalk/5',
                  cellBorders(index),
                )}
              >
                <StatCard level={0} {...figure} />
              </Link>
            ))}
          </GlassPanel>

          <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
            <TournamentsByStatus tournaments={data.tournaments} />

            <GlassPanel
              as="section"
              aria-labelledby="codes-invitation"
              className="flex flex-col gap-4 p-5 sm:p-6"
            >
              <Reveal className="flex flex-col gap-2">
                <h2 id="codes-invitation" className="text-lg text-chalk">
                  Codes d’invitation
                </h2>
                <p className="text-sm text-chalk-muted">
                  {data.usable_invite_codes === 0
                    ? 'Aucun code disponible. Générez-en un par coach à inviter.'
                    : `${formatNumber(data.usable_invite_codes)} ${data.usable_invite_codes > 1 ? 'codes attendent' : 'code attend'} un coach. Chaque code ouvre un compte dans son club.`}
                </p>
              </Reveal>
              <Reveal className="mt-auto">
                <Button
                  to="/app/codes"
                  variant="secondary"
                  icon={TicketCheck}
                  className="w-full"
                >
                  Voir les codes
                </Button>
              </Reveal>
            </GlassPanel>
          </div>
        </>
      )}
    </>
  )
}
