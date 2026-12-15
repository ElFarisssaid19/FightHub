import { Plus, RefreshCw, Search, Trophy, Users } from 'lucide-react'
import { Fragment } from 'react'
import { Reveal } from '../../../components/motion/Reveal'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { Input } from '../../../components/ui/Input'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Pagination } from '../../../components/ui/Pagination'
import { Skeleton } from '../../../components/ui/Skeleton'
import { Spinner } from '../../../components/ui/Spinner'
import { useCurrentUser } from '../../../features/auth/useAuth'
import {
  useAdminTournaments,
  useCoachTournaments,
} from '../../../features/tournaments/useTournaments'
import { cn } from '../../../lib/cn'
import { LIST_GROUP } from '../../../lib/domain'
import { formatNumber, plural } from '../../../lib/format'
import { Deadline, TournamentCard } from './shared'
import { useNow } from './tournamentUtils'
import { useUrlFilters } from './useUrlFilters'

const PER_PAGE = 12

function ListSkeleton() {
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <Spinner label="Chargement des tournois…" className="sr-only" />
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} className="h-40 rounded-sm" />
      ))}
    </div>
  )
}

function ListError({ query }) {
  return (
    <EmptyState
      icon={RefreshCw}
      title="Tournois indisponibles"
      description="Le serveur n’a pas répondu. Réessayez dans un instant."
      action={
        <Button
          variant="secondary"
          loading={query.isFetching}
          onClick={() => query.refetch()}
        >
          Réessayer
        </Button>
      }
    />
  )
}

function ListFooter({ query, onPageChange }) {
  const meta = query.data?.meta
  if (!meta) return null
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-hairline pt-4 sm:flex-row">
      <p className="flex items-center gap-2 text-sm text-chalk-muted tabular-nums">
        {plural(meta.total, 'tournoi')}
        {query.isPlaceholderData && (
          <Spinner size="sm" label="Mise à jour de la liste…" />
        )}
      </p>
      <Pagination
        page={meta.current_page}
        pageCount={meta.last_page}
        onPageChange={onPageChange}
      />
    </div>
  )
}

/** Status filter: one pressed chip at a time, with the count per status. */
function StatusChips({ counts, value, onChange }) {
  const total = counts.reduce((sum, entry) => sum + entry.count, 0)
  const chips = [{ status: '', label: 'Tous', count: total }, ...counts]
  return (
    <div
      role="group"
      aria-label="Filtrer par statut"
      className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
    >
      {chips.map((chip) => {
        const pressed = chip.status === value
        return (
          <button
            key={chip.status || 'all'}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(chip.status)}
            className={cn(
              'inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-medium whitespace-nowrap',
              'transition-colors duration-(--duration-fast) ease-glass',
              pressed
                ? 'bg-chalk text-ink shadow-drop'
                : 'glass-chip text-chalk-soft hover:text-chalk',
            )}
          >
            {chip.label}
            <span
              className={cn(
                'tabular-nums',
                pressed ? 'text-ink/70' : 'text-chalk-soft',
              )}
            >
              {formatNumber(chip.count)}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Super admin: every tournament, newest start first. */
function AdminTournaments() {
  const filters = useUrlFilters()
  const status = filters.get('status')
  const query = useAdminTournaments({
    status,
    search: filters.urlSearch,
    page: filters.page,
    per_page: PER_PAGE,
  })
  const rows = query.data?.data ?? []
  const narrowed = Boolean(status || filters.urlSearch)

  let content
  if (query.isPending) content = <ListSkeleton />
  else if (query.isError) content = <ListError query={query} />
  else if (rows.length === 0)
    content = narrowed ? (
      <EmptyState
        icon={Search}
        title="Aucun tournoi ne correspond"
        description="Changez de statut ou élargissez la recherche."
      />
    ) : (
      <EmptyState
        icon={Trophy}
        title="Aucun tournoi pour l’instant"
        description="Créez un tournoi en brouillon, ajoutez ses catégories, puis ouvrez les inscriptions aux clubs."
        action={
          <Button icon={Plus} to="/app/tournois/nouveau">
            Nouveau tournoi
          </Button>
        }
      />
    )
  else
    content = (
      <ul
        aria-label="Tournois"
        className="grid grid-cols-1 gap-3 lg:grid-cols-2"
      >
        {rows.map((tournament) => (
          <li key={tournament.id} className="min-w-0">
            <TournamentCard
              tournament={tournament}
              to={`/app/tournois/${tournament.id}`}
            />
          </li>
        ))}
      </ul>
    )

  return (
    <>
      <PageHeader
        title="Tournois"
        description="Du brouillon à la pesée : catégories, inscriptions des clubs et pesée officielle."
        primaryAction={{
          label: 'Nouveau tournoi',
          icon: Plus,
          to: '/app/tournois/nouveau',
        }}
      />
      <GlassPanel
        as="section"
        aria-label="Liste des tournois"
        className="p-4 sm:p-6"
      >
        <Reveal className="flex flex-col gap-4">
          <Input
            type="search"
            icon={Search}
            value={filters.search}
            onChange={(event) => filters.setSearch(event.target.value)}
            placeholder="Nom, ville ou lieu"
            aria-label="Rechercher un tournoi"
            className="lg:max-w-sm"
          />
          {query.data?.status_counts && (
            <StatusChips
              counts={query.data.status_counts}
              value={status}
              onChange={(next) => filters.update({ status: next })}
            />
          )}
          {content}
          <ListFooter
            query={query}
            onPageChange={(next) => filters.update({ page: next })}
          />
        </Reveal>
      </GlassPanel>
    </>
  )
}

/** Coach: published tournaments in the order the API sends them. */
function CoachTournaments({ user }) {
  const filters = useUrlFilters()
  const now = useNow()
  const query = useCoachTournaments({
    search: filters.urlSearch,
    page: filters.page,
    per_page: PER_PAGE,
  })
  const rows = query.data?.data ?? []

  let content
  if (query.isPending) content = <ListSkeleton />
  else if (query.isError) content = <ListError query={query} />
  else if (rows.length === 0)
    content = filters.urlSearch ? (
      <EmptyState
        icon={Search}
        title="Aucun tournoi ne correspond"
        description="Élargissez la recherche."
      />
    ) : (
      <EmptyState
        icon={Trophy}
        title="Aucun tournoi publié"
        description="Les tournois apparaissent ici dès que l’organisateur ouvre leurs inscriptions."
      />
    )
  else
    content = (
      <div className="flex flex-col gap-3">
        {rows.map((tournament, index) => {
          const heading =
            index === 0 || rows[index - 1].list_group !== tournament.list_group
          return (
            <Fragment key={tournament.id}>
              {heading && (
                <h2
                  className={cn(
                    'flex items-center gap-3 text-lg text-chalk',
                    index > 0 && 'pt-4',
                  )}
                >
                  {LIST_GROUP[tournament.list_group] ?? tournament.list_group}
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-hairline"
                  />
                </h2>
              )}
              <TournamentCard
                tournament={tournament}
                to={`/app/tournois/${tournament.id}`}
                footer={
                  <div className="flex flex-col gap-2 text-sm text-chalk">
                    {tournament.list_group === 'registration_open' && (
                      <Deadline tournament={tournament} now={now} compact />
                    )}
                    <p className="inline-flex items-center gap-1.5 text-chalk-muted">
                      <Users aria-hidden="true" className="size-3.5" />
                      {tournament.my_registrations_count === 0
                        ? 'Aucun combattant de votre club inscrit'
                        : `${plural(tournament.my_registrations_count, 'combattant')} de votre club ${tournament.my_registrations_count > 1 ? 'inscrits' : 'inscrit'}`}
                    </p>
                  </div>
                }
              />
            </Fragment>
          )
        })}
      </div>
    )

  return (
    <>
      <PageHeader
        title="Tournois"
        description={`Inscrivez les combattants de ${user?.club?.name ?? 'votre club'} aux tournois ouverts avant la date limite.`}
      />
      <GlassPanel
        as="section"
        aria-label="Liste des tournois"
        className="p-4 sm:p-6"
      >
        <Reveal className="flex flex-col gap-4">
          <Input
            type="search"
            icon={Search}
            value={filters.search}
            onChange={(event) => filters.setSearch(event.target.value)}
            placeholder="Nom, ville ou lieu"
            aria-label="Rechercher un tournoi"
            className="lg:max-w-sm"
          />
          {content}
          <ListFooter
            query={query}
            onPageChange={(next) => filters.update({ page: next })}
          />
        </Reveal>
      </GlassPanel>
    </>
  )
}

/** /app/tournois for both roles. */
export function TournamentsPage() {
  const user = useCurrentUser()
  return user?.role === 'super_admin' ? (
    <AdminTournaments />
  ) : (
    <CoachTournaments user={user} />
  )
}
