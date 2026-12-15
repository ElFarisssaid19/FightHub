import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarDays,
  Pencil,
  SearchX,
  Trophy,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { Avatar } from '../../../components/ui/Avatar'
import { Badge, StatusBadge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { Skeleton } from '../../../components/ui/Skeleton'
import { Spinner } from '../../../components/ui/Spinner'
import { Stamp } from '../../../components/ui/Stamp'
import { useToast } from '../../../components/ui/useToast'
import { useCurrentUser } from '../../../features/auth/useAuth'
import {
  useArchiveFighter,
  useFighter,
  useFighterRegistrations,
  useRestoreFighter,
} from '../../../features/fighters/useFighters'
import { errorMessage } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import {
  formatAge,
  formatDate,
  formatNumber,
  formatPreciseWeight,
  formatWeight,
  initials,
} from '../../../lib/format'

/** Big square photo, or the initials in the fight face. */
function PosterPhoto({ fighter }) {
  return (
    <div className="glass-inset relative aspect-square w-full overflow-hidden rounded-none lg:aspect-auto lg:h-full lg:min-h-96">
      {fighter.photo_url ? (
        <img
          src={fighter.photo_url}
          alt={`Photo de ${fighter.full_name}`}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center font-fight text-[clamp(6rem,22vw,11rem)] text-chalk-faint"
        >
          {initials(fighter.full_name)}
        </span>
      )}
    </div>
  )
}

/** Victoires, défaites, nuls as big tabular numbers. */
function Record({ record }) {
  const parts = [
    {
      key: 'wins',
      label: record.wins > 1 ? 'Victoires' : 'Victoire',
      value: record.wins,
    },
    {
      key: 'losses',
      label: record.losses > 1 ? 'Défaites' : 'Défaite',
      value: record.losses,
    },
    {
      key: 'draws',
      label: record.draws > 1 ? 'Nuls' : 'Nul',
      value: record.draws,
    },
  ]

  return (
    <section aria-labelledby="palmares" className="flex flex-col gap-2">
      <h2 id="palmares" className="text-sm font-medium text-chalk-muted">
        Palmarès <span className="sr-only">{record.text}</span>
      </h2>
      <dl className="grid grid-cols-3 divide-x divide-hairline">
        {parts.map((part) => (
          <div key={part.key} className="flex flex-col gap-1 px-4 first:pl-0">
            <dd className="sm:text-7xl font-fight text-6xl text-chalk tabular-nums">
              {formatNumber(part.value)}
            </dd>
            <dt className="text-sm text-chalk-muted">{part.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Figures({ fighter }) {
  const figures = [
    {
      label: 'Âge',
      value: formatAge(fighter.age),
      detail: `né le ${formatDate(fighter.birth_date)}`,
    },
    { label: 'Poids', value: formatPreciseWeight(fighter.weight_kg) },
    {
      label: 'Taille',
      value: fighter.height_cm ? `${fighter.height_cm} cm` : 'Non renseignée',
    },
    { label: 'Licence', value: fighter.license_number ?? 'Aucune' },
  ]

  return (
    <dl className="glass-inset grid grid-cols-2 sm:grid-cols-4">
      {figures.map((figure, index) => (
        <div
          key={figure.label}
          className={cn(
            'flex min-w-0 flex-col gap-1 border-hairline p-4',
            index % 2 === 0 && 'border-r',
            index < 2 && 'border-b sm:border-b-0',
            index === 1 && 'sm:border-r',
          )}
        >
          <dt className="text-xs text-chalk-muted">{figure.label}</dt>
          <dd className="truncate font-medium text-chalk tabular-nums">
            {figure.value}
          </dd>
          {figure.detail && (
            <dd className="text-xs text-chalk-muted">{figure.detail}</dd>
          )}
        </div>
      ))}
    </dl>
  )
}

function Registrations({ fighterId }) {
  const registrations = useFighterRegistrations(fighterId)

  let content
  if (registrations.isPending) {
    content = (
      <div aria-busy="true" className="flex flex-col gap-2">
        <Spinner label="Chargement des tournois…" className="sr-only" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    )
  } else if (registrations.isError) {
    content = (
      <p className="text-sm text-chalk-muted">
        Tournois indisponibles pour l’instant.
      </p>
    )
  } else if (registrations.data.length === 0) {
    content = (
      <EmptyState
        icon={Trophy}
        title="Aucun tournoi pour l’instant"
        description="Ses inscriptions apparaîtront ici dès qu’il sera inscrit à un tournoi."
        className="py-8"
      />
    )
  } else {
    content = (
      <ul className="flex flex-col gap-2">
        {registrations.data.map((registration) => (
          <li
            key={registration.id}
            className="glass-inset flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <Link
                to={`/app/tournois/${registration.tournament.id}`}
                className="self-start rounded-xs font-medium text-chalk hover:underline"
              >
                {registration.tournament.name}
              </Link>
              <p className="flex items-center gap-1.5 text-xs text-chalk-muted">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                {formatDate(registration.tournament.starts_on)}
                {registration.tournament.city &&
                  `, ${registration.tournament.city}`}
              </p>
              <p className="flex flex-wrap items-center gap-2 text-sm text-chalk-muted">
                {registration.category?.name ?? (
                  <Badge tone="warning" size="sm">
                    Sans catégorie
                  </Badge>
                )}
                <StatusBadge
                  type="registration"
                  status={registration.status}
                  size="sm"
                />
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <dl className="flex gap-5 text-sm">
                <div className="flex flex-col">
                  <dt className="text-xs text-chalk-muted">Déclaré</dt>
                  <dd className="text-chalk tabular-nums">
                    {formatWeight(registration.declared_weight_kg)}
                  </dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-xs text-chalk-muted">Pesé</dt>
                  <dd className="text-chalk tabular-nums">
                    {registration.weighed_weight_kg === null
                      ? 'Pas encore'
                      : formatWeight(registration.weighed_weight_kg)}
                  </dd>
                </div>
              </dl>
              <StatusBadge
                type="tournament"
                status={registration.tournament.status}
                size="sm"
              />
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <GlassPanel
      as="section"
      aria-labelledby="tournois-du-combattant"
      className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-2"
    >
      <Reveal
        as="h2"
        id="tournois-du-combattant"
        className="text-lg text-chalk"
      >
        Tournois
      </Reveal>
      <Reveal>{content}</Reveal>
    </GlassPanel>
  )
}

/** /app/fighters/:id: the fighter's profile, laid out like a fight poster. */
export function FighterProfilePage() {
  const { id } = useParams()
  const user = useCurrentUser()
  const { toast } = useToast()
  const fighter = useFighter(id)
  const archive = useArchiveFighter()
  const restore = useRestoreFighter()
  const [confirming, setConfirming] = useState(false)
  const data = fighter.data

  if (fighter.isPending) {
    return (
      <GlassPanel className="flex justify-center p-12">
        <Spinner label="Chargement de la fiche…" />
      </GlassPanel>
    )
  }

  if (fighter.isError) {
    return (
      <GlassPanel>
        <EmptyState
          icon={SearchX}
          title="Combattant introuvable"
          description={
            fighter.error?.response?.status === 404
              ? 'Cette fiche n’existe pas ou n’est pas dans votre club.'
              : errorMessage(fighter.error)
          }
          action={
            <Button variant="secondary" icon={ArrowLeft} to="/app/fighters">
              Retour à la liste
            </Button>
          }
        />
      </GlassPanel>
    )
  }

  async function confirmArchive() {
    try {
      await archive.mutateAsync(data.id)
      toast({ title: `${data.full_name} archivé`, tone: 'success' })
    } catch (error) {
      toast({
        title: 'Archivage impossible',
        description: errorMessage(error),
        tone: 'danger',
      })
    }
  }

  async function handleRestore() {
    try {
      await restore.mutateAsync(data.id)
      toast({ title: `${data.full_name} restauré`, tone: 'success' })
    } catch (error) {
      toast({
        title: 'Restauration impossible',
        description: errorMessage(error),
        tone: 'danger',
      })
    }
  }

  const archived = Boolean(data.archived_at)

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" icon={ArrowLeft} to="/app/fighters">
          {user?.role === 'super_admin' ? 'Fighters' : 'Mes fighters'}
        </Button>
      </div>

      <GlassPanel
        as="article"
        aria-labelledby="nom-du-combattant"
        className="grid grid-cols-1 overflow-hidden lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <PosterPhoto fighter={data} />

        <Reveal className="flex min-w-0 flex-col gap-6 p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex min-w-0 items-center gap-2.5 text-sm text-chalk-muted">
              <Avatar
                name={data.club.name}
                src={data.club.logo_url ?? undefined}
                size="sm"
              />
              <span className="truncate">
                {data.club.name}, {data.club.city}
              </span>
            </span>
            <Badge tone="bright" size="sm">
              {data.level_label}
            </Badge>
            <Badge size="sm">{data.sex_label}</Badge>
            {archived && <Stamp tone="warning">Archivé</Stamp>}
          </div>

          <h1
            id="nom-du-combattant"
            className="xl:text-7xl flex flex-col font-fight text-5xl break-words text-chalk sm:text-6xl"
          >
            <span>{data.first_name}</span> <span>{data.last_name}</span>
          </h1>

          <Record record={data.record} />
          <Figures fighter={data} />

          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            {archived ? (
              <Button
                icon={ArchiveRestore}
                loading={restore.isPending}
                onClick={handleRestore}
              >
                Restaurer
              </Button>
            ) : (
              <>
                <Button icon={Pencil} to={`/app/fighters/${data.id}/modifier`}>
                  Modifier
                </Button>
                <Button
                  variant="ghost"
                  icon={Archive}
                  onClick={() => setConfirming(true)}
                >
                  Archiver
                </Button>
              </>
            )}
          </div>
        </Reveal>
      </GlassPanel>

      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
        <Registrations fighterId={data.id} />
        <GlassPanel
          as="section"
          aria-labelledby="notes-du-combattant"
          className="flex flex-col gap-3 p-5 sm:p-6"
        >
          <Reveal
            as="h2"
            id="notes-du-combattant"
            className="text-lg text-chalk"
          >
            Notes
          </Reveal>
          <Reveal
            as="p"
            className={cn(
              'text-sm leading-relaxed whitespace-pre-line',
              data.notes ? 'text-chalk' : 'text-chalk-muted',
            )}
          >
            {data.notes ?? 'Aucune note pour ce combattant.'}
          </Reveal>
        </GlassPanel>
      </div>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={confirmArchive}
        title={`Archiver ${data.full_name} ?`}
        description="Sa fiche quitte la liste active mais garde son palmarès et ses tournois. Vous pourrez la restaurer."
        confirmLabel="Archiver"
      />
    </>
  )
}
