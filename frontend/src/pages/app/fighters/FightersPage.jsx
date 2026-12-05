import {
  Archive,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FighterCard } from '../../../components/domain/FighterCard'
import { Reveal } from '../../../components/motion/Reveal'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { Input } from '../../../components/ui/Input'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Pagination } from '../../../components/ui/Pagination'
import { SegmentedControl } from '../../../components/ui/SegmentedControl'
import { Select } from '../../../components/ui/Select'
import { Skeleton } from '../../../components/ui/Skeleton'
import { Spinner } from '../../../components/ui/Spinner'
import { Stamp } from '../../../components/ui/Stamp'
import { Table } from '../../../components/ui/Table'
import { Tabs } from '../../../components/ui/Tabs'
import { useCurrentUser } from '../../../features/auth/useAuth'
import { useFighters } from '../../../features/fighters/useFighters'
import { useClubOptions } from '../../../features/invite-codes/useInviteCodes'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import { cn } from '../../../lib/cn'
import { formatAge, formatNumber, formatWeight } from '../../../lib/format'
import { FilterSheet } from './FilterSheet'
import {
  activeFilterCount,
  filterChips,
  readFilters,
  SORT_OPTIONS,
} from './fighterFilters'

const PER_PAGE = 12

const TABS = [
  { id: 'actifs', label: 'Actifs' },
  { id: 'archives', label: 'Archivés' },
]

const VIEWS = [
  { value: 'cartes', label: 'Cartes' },
  { value: 'tableau', label: 'Tableau' },
]

function GridSkeleton() {
  return (
    <div aria-busy="true">
      <Spinner label="Chargement des combattants…" className="sr-only" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="glass-inset flex flex-col gap-5 p-5">
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="w-1/2" />
              </div>
            </div>
            <Skeleton className="h-10" />
          </div>
        ))}
      </div>
    </div>
  )
}

function ArchivedStamp() {
  return (
    <Stamp tone="warning" size="sm">
      Archivé
    </Stamp>
  )
}

function FighterGrid({ fighters, showClub }) {
  return (
    <ul
      aria-label="Combattants"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {fighters.map((fighter) => (
        <li key={fighter.id} className="min-w-0">
          <Link
            to={`/app/fighters/${fighter.id}`}
            aria-label={`Voir la fiche de ${fighter.full_name}`}
            className="block h-full rounded-slab"
          >
            <FighterCard
              name={fighter.full_name}
              club={
                showClub
                  ? `${fighter.club.name}, ${fighter.club.city}`
                  : `${fighter.sex_label}${fighter.license_number ? `, licence ${fighter.license_number}` : ''}`
              }
              age={fighter.age}
              weight={fighter.weight_kg}
              level={fighter.level}
              record={fighter.record}
              photo={fighter.photo_thumb_url ?? undefined}
              stamp={fighter.archived_at ? <ArchivedStamp /> : undefined}
              interactive
              className="h-full"
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function FighterTable({ fighters, showClub }) {
  const columns = [
    {
      key: 'name',
      header: 'Combattant',
      primary: true,
      cell: (fighter) => (
        <Link
          to={`/app/fighters/${fighter.id}`}
          className="flex items-center gap-3 rounded-sm hover:underline"
        >
          <Avatar
            name={fighter.full_name}
            src={fighter.photo_thumb_url ?? undefined}
            size="sm"
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{fighter.full_name}</span>
            {fighter.license_number && (
              <span className="text-xs font-normal text-chalk-muted">
                {fighter.license_number}
              </span>
            )}
          </span>
          {fighter.archived_at && <ArchivedStamp />}
        </Link>
      ),
    },
    ...(showClub
      ? [
          {
            key: 'club',
            header: 'Club',
            cell: (fighter) => (
              <span className="flex flex-col">
                <span>{fighter.club.name}</span>
                <span className="text-xs text-chalk-muted">
                  {fighter.club.city}
                </span>
              </span>
            ),
          },
        ]
      : []),
    { key: 'sex', header: 'Sexe', cell: (fighter) => fighter.sex_label },
    {
      key: 'age',
      header: 'Âge',
      numeric: true,
      cell: (fighter) => formatAge(fighter.age),
    },
    {
      key: 'weight',
      header: 'Poids',
      numeric: true,
      cell: (fighter) => formatWeight(fighter.weight_kg),
    },
    { key: 'level', header: 'Niveau', cell: (fighter) => fighter.level_label },
    {
      key: 'record',
      header: 'Palmarès',
      numeric: true,
      cell: (fighter) => (
        <span className="font-fight text-lg">{fighter.record.text}</span>
      ),
    },
  ]

  return <Table caption="Combattants" columns={columns} rows={fighters} />
}

/** Both roles: the fighters the API lets the user see, filtered and sorted. */
export function FightersPage() {
  const user = useCurrentUser()
  const isAdmin = user?.role === 'super_admin'
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const [sheetOpen, setSheetOpen] = useState(false)
  const debouncedSearch = useDebouncedValue(search.trim(), 300)
  const clubs = useClubOptions({ enabled: isAdmin })

  const tab = searchParams.get('archived') === 'only' ? 'archives' : 'actifs'
  const view = searchParams.get('view') === 'tableau' ? 'tableau' : 'cartes'
  const sort = searchParams.get('sort') ?? 'name'
  const page = Number(searchParams.get('page') ?? 1) || 1
  const filters = readFilters(searchParams)
  const filterCount = activeFilterCount(filters)

  /** Write URL parameters; anything but the page goes back to page 1. */
  function update(changes) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value === '' || value == null) next.delete(key)
          else next.set(key, String(value))
        }
        if (!('page' in changes)) next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  // The debounced search goes to the URL (shareable, survives a reload).
  const urlSearch = searchParams.get('search') ?? ''
  useEffect(() => {
    if (debouncedSearch !== urlSearch) update({ search: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the typed value settles
  }, [debouncedSearch])

  const fighters = useFighters({
    search: urlSearch,
    ...filters,
    club_id: isAdmin ? filters.club_id : '',
    archived: tab === 'archives' ? 'only' : '',
    sort,
    page,
    per_page: PER_PAGE,
  })

  const rows = fighters.data?.data ?? []
  const meta = fighters.data?.meta
  const narrowed = urlSearch !== '' || filterCount > 0
  const clubName = clubs.data?.find(
    (club) => String(club.id) === filters.club_id,
  )?.name
  const chips = filterChips(filters, clubName)
  const title = isAdmin ? 'Fighters' : 'Mes fighters'

  let empty
  if (narrowed) {
    empty = (
      <EmptyState
        icon={Search}
        title="Aucun combattant ne correspond"
        description="Élargissez la recherche ou retirez un filtre."
      />
    )
  } else if (tab === 'archives') {
    empty = (
      <EmptyState
        icon={Archive}
        title="Aucun combattant archivé"
        description="Une fiche archivée garde son palmarès et ses tournois : vous pourrez la restaurer à tout moment."
      />
    )
  } else {
    empty = (
      <EmptyState
        icon={Users}
        title="Aucun combattant enregistré"
        description="Créez la fiche de chaque combattant une fois : elle le suit d’un tournoi à l’autre."
        action={
          <Button icon={UserPlus} to="/app/fighters/nouveau">
            Ajouter un fighter
          </Button>
        }
      />
    )
  }

  let content
  if (fighters.isPending) {
    content = <GridSkeleton />
  } else if (fighters.isError) {
    content = (
      <EmptyState
        icon={RefreshCw}
        title="Combattants indisponibles"
        description="Le serveur n’a pas répondu. Réessayez dans un instant."
        action={
          <Button variant="secondary" onClick={() => fighters.refetch()}>
            Réessayer
          </Button>
        }
      />
    )
  } else if (rows.length === 0) {
    content = empty
  } else {
    content = (
      <div className="flex flex-col gap-4">
        {view === 'tableau' ? (
          <FighterTable fighters={rows} showClub={isAdmin} />
        ) : (
          <FighterGrid fighters={rows} showClub={isAdmin} />
        )}
        {meta && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-hairline pt-4 sm:flex-row">
            <p className="flex items-center gap-2 text-sm text-chalk-muted tabular-nums">
              {formatNumber(meta.total)}{' '}
              {meta.total > 1 ? 'combattants' : 'combattant'}
              {fighters.isPlaceholderData && (
                <Spinner size="sm" label="Mise à jour de la liste…" />
              )}
            </p>
            <Pagination
              page={meta.current_page}
              pageCount={meta.last_page}
              onPageChange={(next) => update({ page: next })}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title={title}
        description={
          isAdmin
            ? 'Toutes les fiches des combattants, de tous les clubs.'
            : `Les fiches des combattants de ${user?.club?.name ?? 'votre club'}.`
        }
        primaryAction={{
          label: 'Ajouter un fighter',
          icon: UserPlus,
          to: '/app/fighters/nouveau',
        }}
      />

      <GlassPanel
        as="section"
        aria-label="Liste des combattants"
        className="p-4 sm:p-6"
      >
        <Reveal className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <Input
              type="search"
              icon={Search}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nom, prénom ou licence"
              aria-label="Rechercher un combattant"
              className="lg:max-w-sm lg:flex-1"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                icon={SlidersHorizontal}
                onClick={() => setSheetOpen(true)}
                aria-label={
                  filterCount > 0
                    ? `Filtres, ${filterCount} actif${filterCount > 1 ? 's' : ''}`
                    : 'Filtres'
                }
              >
                Filtres
                {filterCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-chalk text-xs font-semibold text-ink"
                  >
                    {filterCount}
                  </span>
                )}
              </Button>
              <Select
                aria-label="Trier par"
                value={sort}
                onChange={(event) =>
                  update({
                    sort:
                      event.target.value === 'name' ? '' : event.target.value,
                  })
                }
                options={SORT_OPTIONS}
                className="w-52"
              />
              <SegmentedControl
                label="Affichage"
                options={VIEWS}
                value={view}
                onChange={(next) =>
                  update({ view: next === 'tableau' ? 'tableau' : '' })
                }
              />
            </div>
          </div>

          {chips.length > 0 && (
            <ul aria-label="Filtres actifs" className="flex flex-wrap gap-2">
              {chips.map((chip) => (
                <li key={chip.keys.join('-')}>
                  <button
                    type="button"
                    onClick={() =>
                      update(
                        Object.fromEntries(chip.keys.map((key) => [key, ''])),
                      )
                    }
                    aria-label={`Retirer le filtre ${chip.label}`}
                    className={cn(
                      'glass-chip inline-flex h-8 cursor-pointer items-center gap-1.5 pr-2 pl-3 text-xs font-medium text-chalk',
                      'transition-colors duration-(--duration-fast) hover:bg-chalk/10',
                    )}
                  >
                    {chip.label}
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Tabs
            label="Fiches actives ou archivées"
            value={tab}
            onChange={(next) =>
              update({ archived: next === 'archives' ? 'only' : '' })
            }
            tabs={TABS.map((entry) => ({ ...entry, content }))}
          />
        </Reveal>
      </GlassPanel>

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        filters={filters}
        clubs={isAdmin ? (clubs.data ?? []) : null}
        onApply={(values) => update(values)}
      />
    </>
  )
}
