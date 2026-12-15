import { RefreshCw, Scale, Search } from 'lucide-react'
import { useRef } from 'react'
import { Badge } from '../../../../components/ui/Badge'
import { Button } from '../../../../components/ui/Button'
import { EmptyState } from '../../../../components/ui/EmptyState'
import { Input } from '../../../../components/ui/Input'
import { Pagination } from '../../../../components/ui/Pagination'
import { SegmentedControl } from '../../../../components/ui/SegmentedControl'
import { Select } from '../../../../components/ui/Select'
import { Skeleton } from '../../../../components/ui/Skeleton'
import { Spinner } from '../../../../components/ui/Spinner'
import { useClubOptions } from '../../../../features/invite-codes/useInviteCodes'
import {
  useAdminRegistrations,
  useWeighInProgress,
} from '../../../../features/tournaments/useTournaments'
import { cn } from '../../../../lib/cn'
import { formatNumber, plural } from '../../../../lib/format'
import { useUrlFilters } from '../useUrlFilters'
import { WeighInRow } from './WeighInRow'

const VIEWS = [
  { value: 'a-peser', label: 'À peser', status: 'registered' },
  { value: 'decisions', label: 'Décisions', status: 'pending_decision' },
  { value: 'tous', label: 'Tous', status: '' },
]

const SEGMENTS = [
  { key: 'weighed', label: 'Pesés', className: 'bg-chalk' },
  { key: 'withdrawn', label: 'Forfaits', className: 'bg-warning' },
  { key: 'disqualified', label: 'Disqualifiés', className: 'bg-danger' },
  { key: 'remaining', label: 'Restants', className: 'bg-hairline-strong' },
]

/** One stacked bar: weighed, forfeits, disqualified, remaining. */
function ProgressBar({ counts, size = 'md' }) {
  const total = counts.total || 1
  const summary = SEGMENTS.map(
    (s) => `${counts[s.key]} ${s.label.toLowerCase()}`,
  ).join(', ')
  return (
    <div
      role="img"
      aria-label={`${summary}, sur ${counts.total}`}
      className={cn(
        'flex w-full overflow-hidden rounded-full bg-night/40',
        size === 'sm' ? 'h-1.5' : 'h-3',
      )}
    >
      {SEGMENTS.map((segment) =>
        counts[segment.key] > 0 ? (
          <span
            key={segment.key}
            className={cn('h-full', segment.className)}
            style={{ width: `${(counts[segment.key] / total) * 100}%` }}
          />
        ) : null,
      )}
    </div>
  )
}

function Progress({ progress, onPickCategory, activeCategory }) {
  const t = progress.totals
  const done = t.total > 0 && t.remaining === 0 && t.pending_decision === 0
  const figures = [
    ['Pesés', t.weighed],
    ['Restants', t.remaining],
    ['Maintenus', t.kept],
    ['Forfaits', t.withdrawn],
    ['Disqualifiés', t.disqualified],
  ]
  return (
    <section
      aria-labelledby="avancement"
      className="glass-inset flex flex-col gap-4 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 id="avancement" className="flex items-baseline gap-2">
          <span className="font-fight text-5xl text-chalk tabular-nums">
            {formatNumber(t.total - t.remaining)}
            <span className="text-chalk-muted">/{formatNumber(t.total)}</span>
          </span>
          <span className="text-sm text-chalk-muted">traités</span>
        </h3>
        {done ? (
          <Badge tone="success">Pesée terminée</Badge>
        ) : (
          t.pending_decision > 0 && (
            <Badge tone="warning" pulse>
              {plural(t.pending_decision, 'décision')} à prendre
            </Badge>
          )
        )}
      </div>
      <ProgressBar counts={t} />
      <dl className="flex flex-wrap gap-x-6 gap-y-2">
        {figures.map(([label, value]) => (
          <div key={label} className="flex items-baseline gap-1.5">
            <dd className="text-lg font-medium text-chalk tabular-nums">
              {formatNumber(value)}
            </dd>
            <dt className="text-sm text-chalk-muted">{label}</dt>
          </div>
        ))}
      </dl>
      {progress.categories.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-sm font-medium text-chalk select-none">
            Par catégorie ({progress.categories.length})
          </summary>
          <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            {progress.categories.map((row) => {
              const id = row.category ? String(row.category.id) : 'none'
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={activeCategory === id}
                    onClick={() =>
                      onPickCategory(activeCategory === id ? '' : id)
                    }
                    className={cn(
                      'flex w-full cursor-pointer flex-col gap-2 rounded-sm border px-3 py-2.5 text-left',
                      'transition-colors duration-(--duration-fast) hover:bg-chalk/5',
                      activeCategory === id
                        ? 'border-chalk'
                        : 'border-hairline',
                    )}
                  >
                    <span className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate text-chalk">
                        {row.category?.name ?? 'Sans catégorie'}
                      </span>
                      <span className="shrink-0 text-chalk-muted tabular-nums">
                        {row.total - row.remaining}/{row.total}
                      </span>
                    </span>
                    <ProgressBar counts={row} size="sm" />
                    {(row.pending_decision > 0 || row.kept > 0) && (
                      <span className="flex gap-2 text-xs text-chalk-muted">
                        {row.pending_decision > 0 && (
                          <span className="text-warning-text">
                            {plural(row.pending_decision, 'décision')} à prendre
                          </span>
                        )}
                        {row.kept > 0 && (
                          <span>{plural(row.kept, 'maintenu')}</span>
                        )}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </details>
      )}
    </section>
  )
}

/** Pesée: weigh fighters one after another, take the decisions. */
export function WeighInTab({ tournament }) {
  const filters = useUrlFilters()
  const clubs = useClubOptions()
  const progress = useWeighInProgress(tournament.id)
  const view =
    VIEWS.find((entry) => entry.value === filters.get('vue')) ?? VIEWS[0]
  const categoryId = filters.get('category_id')
  const clubId = filters.get('club_id')
  const list = useAdminRegistrations(tournament.id, {
    search: filters.urlSearch,
    status: view.status,
    category_id: categoryId,
    club_id: clubId,
    sort: 'name',
    page: filters.page,
    per_page: 100,
  })
  const rows = list.data?.data ?? []
  const meta = list.data?.meta
  const inputs = useRef(new Map())

  /** Focus the weight field of the row after `index` (if any). */
  function focusAfter(index) {
    requestAnimationFrame(() => {
      for (let next = index + 1; next < rows.length; next += 1) {
        const element = inputs.current.get(rows[next].id)
        if (element && !element.disabled) {
          element.focus()
          element.select()
          return
        }
      }
    })
  }

  const registerInput = (id) => (element) => {
    if (element) inputs.current.set(id, element)
    else inputs.current.delete(id)
  }

  let content
  if (list.isPending)
    content = (
      <div aria-busy="true" className="flex flex-col gap-2">
        <Spinner label="Chargement de la pesée…" className="sr-only" />
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
    )
  else if (list.isError)
    content = (
      <EmptyState
        icon={RefreshCw}
        title="Liste indisponible"
        description="Le serveur n’a pas répondu. Réessayez dans un instant."
        action={
          <Button variant="secondary" onClick={() => list.refetch()}>
            Réessayer
          </Button>
        }
      />
    )
  else if (rows.length === 0)
    content = (
      <EmptyState
        icon={view.value === 'a-peser' ? Scale : Search}
        title={
          view.value === 'a-peser' && !filters.urlSearch
            ? 'Plus personne à peser ici'
            : view.value === 'decisions'
              ? 'Aucune décision en attente'
              : 'Aucun combattant ne correspond'
        }
        description="Changez de vue, de catégorie ou de club."
      />
    )
  else
    content = (
      <ul aria-label="Combattants à la pesée" className="flex flex-col gap-2">
        {rows.map((registration, index) => (
          <WeighInRow
            key={registration.id}
            tournament={tournament}
            registration={registration}
            registerInput={registerInput(registration.id)}
            onDone={() => focusAfter(index)}
          />
        ))}
      </ul>
    )

  return (
    <div className="flex flex-col gap-4">
      {progress.data ? (
        <Progress
          progress={progress.data}
          activeCategory={categoryId}
          onPickCategory={(id) =>
            filters.update({ category_id: id, vue: 'tous' })
          }
        />
      ) : (
        <Skeleton className="h-40" />
      )}

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <Input
          type="search"
          icon={Search}
          value={filters.search}
          onChange={(event) => filters.setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              focusAfter(-1)
            }
          }}
          placeholder="Nom ou licence, puis Entrée"
          aria-label="Rechercher un combattant à peser"
          className="lg:w-72"
        />
        <SegmentedControl
          label="Vue"
          options={VIEWS}
          value={view.value}
          onChange={(next) =>
            filters.update({ vue: next === 'a-peser' ? '' : next })
          }
        />
        <Select
          aria-label="Catégorie"
          value={categoryId}
          onChange={(event) =>
            filters.update({ category_id: event.target.value })
          }
          options={[
            { value: '', label: 'Toutes les catégories' },
            { value: 'none', label: 'Sans catégorie' },
            ...tournament.categories.map((c) => ({
              value: String(c.id),
              label: c.name,
            })),
          ]}
          className="lg:w-56"
        />
        <Select
          aria-label="Club"
          value={clubId}
          onChange={(event) => filters.update({ club_id: event.target.value })}
          options={[
            { value: '', label: 'Tous les clubs' },
            ...(clubs.data ?? []).map((club) => ({
              value: String(club.id),
              label: club.name,
            })),
          ]}
          className="lg:w-48"
        />
      </div>
      <p className="text-xs text-chalk-muted">
        Tapez le poids puis Entrée : la pesée est enregistrée et le curseur
        passe au combattant suivant. La tolérance de{' '}
        {String(tournament.weigh_in_tolerance_kg).replace('.', ',')} kg
        s’applique à la limite haute.
      </p>

      {content}

      {meta && meta.last_page > 1 && (
        <div className="flex justify-end">
          <Pagination
            page={meta.current_page}
            pageCount={meta.last_page}
            onPageChange={(next) => filters.update({ page: next })}
          />
        </div>
      )}
    </div>
  )
}
