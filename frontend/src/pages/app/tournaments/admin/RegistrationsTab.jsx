import {
  Ban,
  Download,
  EllipsisVertical,
  RefreshCw,
  RotateCcw,
  Search,
  UserMinus,
  UserPlus,
  Users,
  Weight,
} from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '../../../../components/ui/Avatar'
import { StatusBadge } from '../../../../components/ui/Badge'
import { Button } from '../../../../components/ui/Button'
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog'
import { DropdownMenu } from '../../../../components/ui/DropdownMenu'
import { EmptyState } from '../../../../components/ui/EmptyState'
import { Input } from '../../../../components/ui/Input'
import { Pagination } from '../../../../components/ui/Pagination'
import { Select } from '../../../../components/ui/Select'
import { Skeleton } from '../../../../components/ui/Skeleton'
import { Spinner } from '../../../../components/ui/Spinner'
import { Table } from '../../../../components/ui/Table'
import { useToast } from '../../../../components/ui/useToast'
import { useClubOptions } from '../../../../features/invite-codes/useInviteCodes'
import { exportRegistrations } from '../../../../features/tournaments/exportCsv'
import {
  useAdminRegistrations,
  useDisqualifyRegistration,
  useReinstateRegistration,
  useRemoveAdminRegistration,
  useUpdateAdminRegistration,
} from '../../../../features/tournaments/useTournaments'
import {
  REGISTRATION_FILTERS,
  REGISTRATION_SORTS,
} from '../../../../lib/domain'
import { formatPreciseWeight, plural } from '../../../../lib/format'
import { RegistrationComposer } from '../RegistrationComposer'
import { CategoryName, WeightCheckBadges } from '../shared'
import { reinstatementToast, useErrorToast } from '../tournamentUtils'
import { useUrlFilters } from '../useUrlFilters'
import { WeightDialog } from '../WeightDialog'

const PER_PAGE = 25
const ACTIVE = ['registered', 'weighed_in']
const ENDED = ['withdrawn', 'disqualified']

/** Inscriptions: every registration, all clubs, with filters in the URL. */
export function RegistrationsTab({ tournament }) {
  const { toast } = useToast()
  const notify = useErrorToast()
  const filters = useUrlFilters()
  const clubs = useClubOptions()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirming, setConfirming] = useState(null) // { kind, registration }
  const [exporting, setExporting] = useState(false)
  const updateWeight = useUpdateAdminRegistration()
  const remove = useRemoveAdminRegistration()
  const disqualify = useDisqualifyRegistration()
  const reinstate = useReinstateRegistration()

  const values = {
    club_id: filters.get('club_id'),
    category_id: filters.get('category_id'),
    status: filters.get('status'),
    sort: filters.get('sort'),
  }
  const query = useAdminRegistrations(tournament.id, {
    search: filters.urlSearch,
    ...values,
    page: filters.page,
    per_page: PER_PAGE,
  })
  const rows = query.data?.data ?? []
  const meta = query.data?.meta
  const can = tournament.can
  const narrowed = Boolean(
    filters.urlSearch || values.club_id || values.category_id || values.status,
  )

  async function runConfirmed() {
    const { kind, registration } = confirming
    const input = { tournamentId: tournament.id, id: registration.id }
    const name = registration.fighter.full_name
    try {
      if (kind === 'remove') {
        const result = await remove.mutateAsync(input)
        toast({
          title: result ? `${name} : forfait` : 'Inscription supprimée',
          description: result ? undefined : name,
          tone: 'success',
        })
      } else if (kind === 'disqualify') {
        await disqualify.mutateAsync(input)
        toast({
          title: 'Disqualification enregistrée',
          description: name,
          tone: 'success',
        })
      } else {
        toast(reinstatementToast(await reinstate.mutateAsync(input)))
      }
    } catch (error) {
      notify(error)
    }
  }

  async function handleExport() {
    setExporting(true)
    try {
      const filename = await exportRegistrations(tournament.id, {
        search: filters.urlSearch,
        club_id: values.club_id,
        category_id: values.category_id,
        status: values.status,
      })
      toast({
        title: 'Export téléchargé',
        description: filename,
        tone: 'success',
      })
    } catch (error) {
      notify(error, 'Export impossible')
    } finally {
      setExporting(false)
    }
  }

  function actionsFor(registration) {
    const items = []
    const active = ACTIVE.includes(registration.status)
    if (can.register && registration.status === 'registered')
      items.push({
        label: 'Modifier le poids déclaré',
        icon: Weight,
        onSelect: () => setEditing(registration),
      })
    if (can.removal && active)
      items.push({
        label:
          can.removal === 'delete'
            ? 'Supprimer l’inscription'
            : 'Déclarer forfait',
        icon: UserMinus,
        onSelect: () => setConfirming({ kind: 'remove', registration }),
      })
    if (can.disqualify && active)
      items.push({
        label: 'Disqualifier',
        icon: Ban,
        tone: 'danger',
        onSelect: () => setConfirming({ kind: 'disqualify', registration }),
      })
    if (can.reinstate && ENDED.includes(registration.status))
      items.push({
        label: 'Réintégrer',
        icon: RotateCcw,
        onSelect: () => setConfirming({ kind: 'reinstate', registration }),
      })
    return items
  }

  const columns = [
    {
      key: 'fighter',
      header: 'Combattant',
      primary: true,
      cell: (r) => (
        <span className="flex items-center gap-3">
          <Avatar
            name={r.fighter.full_name}
            src={r.fighter.photo_thumb_url ?? undefined}
            size="sm"
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{r.fighter.full_name}</span>
            <span className="truncate text-xs font-normal text-chalk-muted">
              {r.club.name}
              {r.fighter.license_number ? `, ${r.fighter.license_number}` : ''}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: 'category',
      header: 'Catégorie',
      cell: (r) => <CategoryName category={r.category} />,
    },
    {
      key: 'weight',
      header: 'Poids',
      numeric: true,
      cell: (r) => (
        <span className="flex flex-col items-end">
          <span>{formatPreciseWeight(r.declared_weight_kg)}</span>
          {r.weighed_weight_kg !== null && (
            <span className="text-xs text-chalk-muted">
              pesé {formatPreciseWeight(r.weighed_weight_kg)}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'check',
      header: 'Contrôle',
      cell: (r) =>
        r.weight_check ? (
          <WeightCheckBadges registration={r} />
        ) : (
          <span className="text-chalk-muted">Non pesé</span>
        ),
    },
    {
      key: 'status',
      header: 'Statut',
      cell: (r) => (
        <StatusBadge type="registration" status={r.status} size="sm" />
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'end',
      cell: (r) => {
        const items = actionsFor(r)
        if (items.length === 0) return null
        return (
          <DropdownMenu
            label={`Actions pour ${r.fighter.full_name}`}
            items={items}
            trigger={(props) => (
              <Button
                variant="ghost"
                size="sm"
                icon={EllipsisVertical}
                iconOnly
                label={`Actions pour ${r.fighter.full_name}`}
                {...props}
              />
            )}
          />
        )
      },
    },
  ]

  let content
  if (query.isPending)
    content = (
      <div aria-busy="true" className="flex flex-col gap-2">
        <Spinner label="Chargement des inscriptions…" className="sr-only" />
        {[0, 1, 2, 3, 4].map((index) => (
          <Skeleton key={index} className="h-14" />
        ))}
      </div>
    )
  else if (query.isError)
    content = (
      <EmptyState
        icon={RefreshCw}
        title="Inscriptions indisponibles"
        description="Le serveur n’a pas répondu. Réessayez dans un instant."
        action={
          <Button variant="secondary" onClick={() => query.refetch()}>
            Réessayer
          </Button>
        }
      />
    )
  else
    content = (
      <Table
        caption="Inscriptions"
        columns={columns}
        rows={rows}
        empty={
          narrowed ? (
            <EmptyState
              icon={Search}
              title="Aucune inscription ne correspond"
              description="Retirez un filtre ou élargissez la recherche."
            />
          ) : (
            <EmptyState
              icon={Users}
              title="Aucune inscription"
              description={
                can.register
                  ? 'Les coachs inscrivent leurs combattants ; vous pouvez aussi en ajouter de tous les clubs.'
                  : 'Aucun combattant n’est inscrit à ce tournoi.'
              }
            />
          )
        }
      />
    )

  const confirmCopy =
    confirming &&
    {
      remove:
        can.removal === 'delete'
          ? {
              title: `Supprimer l’inscription de ${confirming.registration.fighter.full_name} ?`,
              description:
                'Les inscriptions sont ouvertes : elle est supprimée et pourra être refaite.',
              label: 'Supprimer',
            }
          : {
              title: `Déclarer ${confirming.registration.fighter.full_name} forfait ?`,
              description:
                'L’inscription reste dans la liste au statut Forfait. Vous pourrez la réintégrer.',
              label: 'Déclarer forfait',
            },
      disqualify: {
        title: `Disqualifier ${confirming.registration.fighter.full_name} ?`,
        description:
          'L’inscription passe au statut Disqualifié. Le poids de pesée est conservé ; vous pourrez la réintégrer jusqu’au tirage.',
        label: 'Disqualifier',
      },
      reinstate: {
        title: `Réintégrer ${confirming.registration.fighter.full_name} ?`,
        description:
          'L’inscription redevient active ; sa catégorie est recalculée avec son poids.',
        label: 'Réintégrer',
      },
    }[confirming.kind]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-chalk-muted tabular-nums">
          {meta ? plural(meta.total, 'inscription') : '…'}
          {query.isPlaceholderData && (
            <Spinner
              size="sm"
              label="Mise à jour de la liste…"
              className="ml-2 inline-flex"
            />
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            icon={Download}
            loading={exporting}
            onClick={handleExport}
          >
            Exporter en CSV
          </Button>
          {can.register && !adding && (
            <Button icon={UserPlus} onClick={() => setAdding(true)}>
              Ajouter des combattants
            </Button>
          )}
        </div>
      </div>

      {adding && (
        <section
          aria-labelledby="ajout-combattants"
          className="glass-inset flex flex-col gap-4 p-4 sm:p-5"
        >
          <div className="flex flex-col gap-1">
            <h3 id="ajout-combattants" className="text-lg text-chalk">
              Ajouter des combattants
            </h3>
            <p className="text-sm text-chalk-muted">
              Tous les clubs, jusqu’au tirage au sort, même après la date
              limite. Une inscription ajoutée pendant la pesée est à peser.
            </p>
          </div>
          <RegistrationComposer
            scope="admin"
            tournament={tournament}
            onClose={() => setAdding(false)}
          />
        </section>
      )}

      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap">
        <Input
          type="search"
          icon={Search}
          value={filters.search}
          onChange={(event) => filters.setSearch(event.target.value)}
          placeholder="Nom, prénom ou licence"
          aria-label="Rechercher une inscription"
          className="lg:w-64"
        />
        <Select
          aria-label="Club"
          value={values.club_id}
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
        <Select
          aria-label="Catégorie"
          value={values.category_id}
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
          aria-label="Statut"
          value={values.status}
          onChange={(event) => filters.update({ status: event.target.value })}
          options={REGISTRATION_FILTERS}
          className="lg:w-56"
        />
        <Select
          aria-label="Trier par"
          value={values.sort || 'name'}
          onChange={(event) =>
            filters.update({
              sort: event.target.value === 'name' ? '' : event.target.value,
            })
          }
          options={REGISTRATION_SORTS}
          className="lg:w-44"
        />
      </div>

      {content}

      {meta && meta.last_page > 1 && (
        <div className="flex justify-center border-t border-hairline pt-4 sm:justify-end">
          <Pagination
            page={meta.current_page}
            pageCount={meta.last_page}
            onPageChange={(next) => filters.update({ page: next })}
          />
        </div>
      )}

      <WeightDialog
        registration={editing}
        onClose={() => setEditing(null)}
        onSubmit={async (weight) => {
          const updated = await updateWeight.mutateAsync({
            tournamentId: tournament.id,
            id: editing.id,
            weight,
          })
          toast({
            title: 'Poids déclaré enregistré',
            description: `${updated.fighter.full_name} : ${formatPreciseWeight(updated.declared_weight_kg)}, ${updated.category?.name ?? 'sans catégorie'}.`,
            tone: 'success',
          })
        }}
      />
      <ConfirmDialog
        open={Boolean(confirming)}
        onClose={() => setConfirming(null)}
        onConfirm={runConfirmed}
        title={confirmCopy?.title ?? ''}
        description={confirmCopy?.description}
        confirmLabel={confirmCopy?.label ?? 'Confirmer'}
        tone={confirming?.kind === 'reinstate' ? 'primary' : 'danger'}
      />
    </div>
  )
}
