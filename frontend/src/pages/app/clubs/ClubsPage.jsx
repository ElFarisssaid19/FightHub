import {
  Building2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { Input } from '../../../components/ui/Input'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Pagination } from '../../../components/ui/Pagination'
import { Select } from '../../../components/ui/Select'
import { Skeleton } from '../../../components/ui/Skeleton'
import { Spinner } from '../../../components/ui/Spinner'
import { useToast } from '../../../components/ui/useToast'
import { useClubs, useDeleteClub } from '../../../features/clubs/useClubs'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import { errorMessage } from '../../../lib/api'
import { formatNumber } from '../../../lib/format'
import { ClubFormModal } from './ClubFormModal'

function ClubCard({ club, onEdit, onDelete }) {
  const counts = [
    { label: 'Coachs', value: club.counts.coaches },
    { label: 'Fighters', value: club.counts.fighters },
    { label: 'Codes', value: club.counts.usable_invite_codes },
  ]

  return (
    <article
      aria-labelledby={`salle-${club.id}`}
      className="glass-inset relative flex h-full flex-col gap-5 p-5 transition-colors duration-(--duration-fast) hover:bg-chalk/5"
    >
      <div className="flex items-start gap-4">
        <Avatar name={club.name} src={club.logo_url ?? undefined} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 id={`salle-${club.id}`} className="text-lg text-chalk">
            <Link
              to={`/app/salles/${club.id}`}
              className="rounded-xs after:absolute after:inset-0 after:rounded-sm"
            >
              {club.name}
            </Link>
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-chalk-muted">
            <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
            {club.city}
          </p>
        </div>
        <div className="relative z-10 -mt-1 -mr-2 flex">
          <Button
            variant="ghost"
            size="sm"
            icon={Pencil}
            iconOnly
            label={`Modifier ${club.name}`}
            onClick={() => onEdit(club)}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            iconOnly
            label={`Supprimer ${club.name}`}
            onClick={() => onDelete(club)}
          />
        </div>
      </div>
      <dl className="mt-auto grid grid-cols-3 divide-x divide-hairline border-t border-hairline pt-4">
        {counts.map((count) => (
          <div
            key={count.label}
            className="flex flex-col gap-0.5 px-3 first:pl-0"
          >
            <dt className="text-xs text-chalk-muted">{count.label}</dt>
            <dd className="font-fight text-2xl text-chalk tabular-nums">
              {formatNumber(count.value ?? 0)}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

function CardsSkeleton() {
  return (
    <div aria-busy="true">
      <Spinner label="Chargement des salles…" className="sr-only" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="glass-inset flex flex-col gap-4 p-5">
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-full" />
              <Skeleton className="h-5 w-40" />
            </div>
            <Skeleton className="h-10" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Super admin: every club with its counts; create, edit, delete. */
export function ClubsPage() {
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [city, setCity] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [editOpen, setEditOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const debouncedSearch = useDebouncedValue(search.trim(), 300)
  const clubs = useClubs({ search: debouncedSearch, city, page })
  const remove = useDeleteClub()

  const rows = clubs.data?.data ?? []
  const meta = clubs.data?.meta
  const cities = clubs.data?.cities ?? []
  const filtered = debouncedSearch !== '' || city !== ''

  async function confirmDelete() {
    try {
      await remove.mutateAsync(toDelete.id)
      toast({ title: `${toDelete.name} supprimé`, tone: 'success' })
    } catch (error) {
      toast({
        title: 'Suppression impossible',
        description: errorMessage(error),
        tone: 'danger',
      })
    }
  }

  let content
  if (clubs.isPending) {
    content = <CardsSkeleton />
  } else if (clubs.isError) {
    content = (
      <EmptyState
        icon={RefreshCw}
        title="Salles indisponibles"
        description="Le serveur n’a pas répondu. Réessayez dans un instant."
        action={
          <Button variant="secondary" onClick={() => clubs.refetch()}>
            Réessayer
          </Button>
        }
      />
    )
  } else if (rows.length === 0) {
    content = filtered ? (
      <EmptyState
        icon={Search}
        title="Aucune salle ne correspond"
        description="Changez la recherche ou la ville."
      />
    ) : (
      <EmptyState
        icon={Building2}
        title="Aucune salle pour l’instant"
        description="Créez une salle, puis invitez son coach avec un code."
        action={
          <Button icon={Plus} onClick={() => setCreating(true)}>
            Nouvelle salle
          </Button>
        }
      />
    )
  } else {
    content = (
      <div className="flex flex-col gap-4">
        <ul
          aria-label="Salles"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {rows.map((club) => (
            <li key={club.id}>
              <ClubCard
                club={club}
                onEdit={(next) => {
                  setEditing(next)
                  setEditOpen(true)
                }}
                onDelete={setToDelete}
              />
            </li>
          ))}
        </ul>
        {meta && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-hairline pt-4 sm:flex-row">
            <p className="flex items-center gap-2 text-sm text-chalk-muted tabular-nums">
              {formatNumber(meta.total)} {meta.total > 1 ? 'salles' : 'salle'}
              {clubs.isPlaceholderData && (
                <Spinner size="sm" label="Mise à jour de la liste…" />
              )}
            </p>
            <Pagination
              page={meta.current_page}
              pageCount={meta.last_page}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Salles"
        description="Les clubs, leurs coachs et leurs combattants."
        primaryAction={{
          label: 'Nouvelle salle',
          icon: Plus,
          onClick: () => setCreating(true),
        }}
      />

      <GlassPanel
        as="section"
        aria-label="Liste des salles"
        className="p-4 sm:p-6"
      >
        <Reveal className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
            <Input
              type="search"
              icon={Search}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Nom ou ville"
              aria-label="Rechercher une salle"
            />
            <Select
              aria-label="Filtrer par ville"
              value={city}
              onChange={(event) => {
                setCity(event.target.value)
                setPage(1)
              }}
              options={[
                { value: '', label: 'Toutes les villes' },
                ...cities.map((name) => ({ value: name, label: name })),
              ]}
            />
          </div>
          {content}
        </Reveal>
      </GlassPanel>

      <ClubFormModal open={creating} onClose={() => setCreating(false)} />
      <ClubFormModal
        open={editOpen}
        club={editing}
        onClose={() => setEditOpen(false)}
      />
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title={`Supprimer ${toDelete?.name ?? 'la salle'} ?`}
        description="Ses codes d’invitation sont supprimés avec elle. Une salle qui a encore des coachs ou des combattants ne peut pas être supprimée."
        confirmLabel="Supprimer la salle"
      />
    </>
  )
}
