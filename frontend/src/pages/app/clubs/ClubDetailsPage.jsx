import {
  ArrowLeft,
  MapPin,
  Pencil,
  Phone,
  SearchX,
  TicketCheck,
  TicketPlus,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { Avatar } from '../../../components/ui/Avatar'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Spinner } from '../../../components/ui/Spinner'
import { Stamp } from '../../../components/ui/Stamp'
import { StatCard } from '../../../components/ui/StatCard'
import { Table } from '../../../components/ui/Table'
import { useToast } from '../../../components/ui/useToast'
import {
  useClub,
  useDeactivateCoach,
  useReactivateCoach,
} from '../../../features/clubs/useClubs'
import { useInviteCodes } from '../../../features/invite-codes/useInviteCodes'
import { errorMessage } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import { INVITE_CODE_STATUS } from '../../../lib/domain'
import { formatDate } from '../../../lib/format'
import { GenerateCodesModal } from '../codes/GenerateCodesModal'
import { ClubFormModal } from './ClubFormModal'

function figureBorders(index) {
  return cn(
    'border-hairline',
    index % 2 === 0 && 'border-r',
    index < 2 && 'border-b xl:border-b-0',
    (index === 1 || index === 2) && 'xl:border-r',
  )
}

function Coaches({ club }) {
  const { toast } = useToast()
  const deactivate = useDeactivateCoach()
  const reactivate = useReactivateCoach()
  const [target, setTarget] = useState(null)
  const [open, setOpen] = useState(false)
  const deactivating = target && !target.deactivated_at

  async function confirm() {
    const mutation = deactivating ? deactivate : reactivate
    try {
      await mutation.mutateAsync(target.id)
      toast({
        title: deactivating
          ? `${target.name} est désactivé`
          : `${target.name} est réactivé`,
        tone: 'success',
      })
    } catch (error) {
      toast({
        title: 'Action impossible',
        description: errorMessage(error),
        tone: 'danger',
      })
    }
  }

  function ask(coach) {
    setTarget(coach)
    setOpen(true)
  }

  const columns = [
    {
      key: 'name',
      header: 'Coach',
      primary: true,
      cell: (coach) => (
        <span className="flex items-center gap-3">
          <Avatar name={coach.name} size="sm" />
          <span className="flex min-w-0 flex-col">
            <span>{coach.name}</span>
            <span className="text-xs font-normal text-chalk-muted">
              {coach.email}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: 'phone',
      header: 'Téléphone',
      cell: (coach) =>
        coach.phone ?? <span className="text-chalk-muted">Non renseigné</span>,
    },
    {
      key: 'status',
      header: 'Statut',
      cell: (coach) =>
        coach.deactivated_at ? (
          <Badge tone="danger" size="sm">
            Désactivé
          </Badge>
        ) : (
          <Badge tone="success" size="sm">
            Actif
          </Badge>
        ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'end',
      cell: (coach) =>
        coach.deactivated_at ? (
          <Button
            variant="ghost"
            size="sm"
            icon={UserCheck}
            onClick={() => ask(coach)}
          >
            Réactiver
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            icon={UserX}
            onClick={() => ask(coach)}
          >
            Désactiver
          </Button>
        ),
    },
  ]

  return (
    <GlassPanel
      as="section"
      aria-labelledby="coachs-du-club"
      className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-2"
    >
      <Reveal as="h2" id="coachs-du-club" className="text-lg text-chalk">
        Coachs
      </Reveal>
      <Reveal>
        <Table
          caption="Coachs du club"
          columns={columns}
          rows={club.coaches}
          empty={
            <EmptyState
              icon={Users}
              title="Aucun coach"
              description="Générez un code d’invitation : le coach crée son compte et rejoint ce club."
              className="py-8"
            />
          }
        />
      </Reveal>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        tone={deactivating ? 'danger' : 'primary'}
        title={
          deactivating
            ? `Désactiver ${target?.name ?? 'ce coach'} ?`
            : `Réactiver ${target?.name ?? 'ce coach'} ?`
        }
        description={
          deactivating
            ? 'Il est déconnecté tout de suite et ne peut plus se connecter. Ses combattants restent dans le club.'
            : 'Il pourra de nouveau se connecter avec son mot de passe.'
        }
        confirmLabel={deactivating ? 'Désactiver' : 'Réactiver'}
      />
    </GlassPanel>
  )
}

function ClubCodes({ clubId, onGenerate }) {
  const codes = useInviteCodes({ club_id: clubId, page: 1 })
  const rows = codes.data?.data ?? []

  let content
  if (codes.isPending) content = <Spinner label="Chargement des codes…" />
  else if (codes.isError)
    content = <p className="text-sm text-chalk-muted">Codes indisponibles.</p>
  else if (rows.length === 0)
    content = (
      <p className="text-sm text-chalk-muted">
        Aucun code pour ce club. Générez-en un pour inviter un coach.
      </p>
    )
  else
    content = (
      <ul className="flex flex-col gap-2">
        {rows.slice(0, 6).map((code) => {
          const status = INVITE_CODE_STATUS[code.status]
          return (
            <li
              key={code.id}
              className="glass-inset flex items-center justify-between gap-3 px-4 py-3"
            >
              <span className="flex flex-col">
                <span className="font-fight text-lg tracking-[0.06em]">
                  {code.code}
                </span>
                <span className="text-xs text-chalk-muted">
                  {code.used_by
                    ? `Utilisé par ${code.used_by.name}`
                    : code.expires_at
                      ? `Expire le ${formatDate(code.expires_at)}`
                      : 'Sans expiration'}
                </span>
              </span>
              {status && (
                <Stamp tone={status.tone} size="sm">
                  {status.label}
                </Stamp>
              )}
            </li>
          )
        })}
      </ul>
    )

  return (
    <GlassPanel
      as="section"
      aria-labelledby="codes-du-club"
      className="flex flex-col gap-4 p-5 sm:p-6"
    >
      <Reveal as="h2" id="codes-du-club" className="text-lg text-chalk">
        Codes d’invitation
      </Reveal>
      <Reveal>{content}</Reveal>
      <Reveal className="mt-auto flex flex-col gap-2">
        <Button variant="secondary" icon={TicketPlus} onClick={onGenerate}>
          Générer un code
        </Button>
        <Button
          variant="ghost"
          icon={TicketCheck}
          to="/app/codes"
          className="w-full"
        >
          Tous les codes
        </Button>
      </Reveal>
    </GlassPanel>
  )
}

/** Super admin: a club, its coaches, fighters and invite codes. */
export function ClubDetailsPage() {
  const { id } = useParams()
  const club = useClub(id)
  const [editing, setEditing] = useState(false)
  const [generating, setGenerating] = useState(false)
  const data = club.data

  if (club.isPending) {
    return (
      <GlassPanel className="flex justify-center p-12">
        <Spinner label="Chargement de la salle…" />
      </GlassPanel>
    )
  }

  if (club.isError) {
    return (
      <GlassPanel>
        <EmptyState
          icon={SearchX}
          title="Salle introuvable"
          description="Cette salle n’existe pas ou a été supprimée."
          action={
            <Button variant="secondary" icon={ArrowLeft} to="/app/salles">
              Retour aux salles
            </Button>
          }
        />
      </GlassPanel>
    )
  }

  const figures = [
    {
      id: 'coaches',
      label: 'Coachs actifs',
      value: data.counts.active_coaches,
    },
    { id: 'fighters', label: 'Combattants', value: data.counts.fighters },
    { id: 'archived', label: 'Archivés', value: data.counts.archived_fighters },
    {
      id: 'codes',
      label: 'Codes disponibles',
      value: data.counts.usable_invite_codes,
    },
  ]

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" icon={ArrowLeft} to="/app/salles">
          Salles
        </Button>
      </div>
      <PageHeader
        title={data.name}
        meta={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-chalk-muted">
            <span className="flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-3.5" />
              {data.city}
            </span>
            {data.phone && (
              <span className="flex items-center gap-1.5">
                <Phone aria-hidden="true" className="size-3.5" />
                {data.phone}
              </span>
            )}
          </span>
        }
        actions={
          <Button
            variant="secondary"
            icon={Pencil}
            onClick={() => setEditing(true)}
          >
            Modifier
          </Button>
        }
        primaryAction={{
          label: 'Générer un code',
          icon: TicketPlus,
          onClick: () => setGenerating(true),
        }}
      />

      <GlassPanel
        as="section"
        aria-label="Chiffres du club"
        className="grid grid-cols-2 overflow-hidden xl:grid-cols-4"
      >
        {figures.map(({ id: key, ...figure }, index) => (
          <StatCard
            key={key}
            level={0}
            className={figureBorders(index)}
            {...figure}
          />
        ))}
      </GlassPanel>

      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
        <Coaches club={data} />
        <div className="flex flex-col gap-5 sm:gap-6">
          <GlassPanel
            as="section"
            aria-labelledby="fighters-du-club"
            className="flex flex-col gap-3 p-5 sm:p-6"
          >
            <Reveal className="flex items-center gap-4">
              <Avatar
                name={data.name}
                src={data.logo_url ?? undefined}
                size="lg"
              />
              <div className="flex flex-col gap-1">
                <h2 id="fighters-du-club" className="text-lg text-chalk">
                  Fighters
                </h2>
                <p className="text-sm text-chalk-muted">
                  {data.counts.fighters === 0
                    ? 'Aucun combattant actif.'
                    : `${data.counts.fighters} actif${data.counts.fighters > 1 ? 's' : ''}, ${data.counts.archived_fighters} archivé${data.counts.archived_fighters > 1 ? 's' : ''}.`}
                </p>
              </div>
            </Reveal>
            <Reveal>
              <Button
                variant="secondary"
                icon={Users}
                to={`/app/fighters?club_id=${data.id}`}
                className="w-full"
              >
                Voir ses fighters
              </Button>
            </Reveal>
          </GlassPanel>
          <ClubCodes clubId={data.id} onGenerate={() => setGenerating(true)} />
        </div>
      </div>

      <ClubFormModal
        open={editing}
        club={data}
        onClose={() => setEditing(false)}
      />
      <GenerateCodesModal
        open={generating}
        defaultClubId={data.id}
        onClose={() => setGenerating(false)}
      />
    </>
  )
}
