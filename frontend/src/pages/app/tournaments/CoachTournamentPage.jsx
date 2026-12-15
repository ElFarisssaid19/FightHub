import {
  ArrowLeft,
  ChevronDown,
  Lock,
  SearchX,
  UserMinus,
  UserPlus,
  Weight,
} from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { Badge, StatusBadge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { EmptyState } from '../../../components/ui/EmptyState'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Spinner } from '../../../components/ui/Spinner'
import { useToast } from '../../../components/ui/useToast'
import {
  useCoachTournament,
  useRemoveCoachRegistration,
  useUpdateCoachRegistration,
} from '../../../features/tournaments/useTournaments'
import {
  formatDateRange,
  formatPreciseWeight,
  plural,
} from '../../../lib/format'
import { RegistrationComposer } from './RegistrationComposer'
import {
  CategoryName,
  Deadline,
  TournamentStamp,
  WeightCheckBadges,
} from './shared'
import { groupCategories, useErrorToast, useNow } from './tournamentUtils'
import { WeightDialog } from './WeightDialog'

const ACTIVE = ['registered', 'weighed_in']

function RegistrationClosed({ tournament }) {
  let text = 'Les inscriptions à ce tournoi sont fermées.'
  if (
    tournament.status === 'registration_open' &&
    tournament.registration_deadline_passed
  )
    text =
      'La date limite est passée : vous ne pouvez plus inscrire de combattants ni modifier les poids. Un retrait reste possible.'
  return (
    <p className="glass-inset flex items-start gap-2.5 px-4 py-3 text-sm text-chalk-muted">
      <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {text}
    </p>
  )
}

function MyRegistrations({ tournament }) {
  const { toast } = useToast()
  const notify = useErrorToast()
  const update = useUpdateCoachRegistration()
  const remove = useRemoveCoachRegistration()
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const { can } = tournament
  const list = tournament.my_registrations

  async function confirmRemove() {
    try {
      const result = await remove.mutateAsync({
        tournamentId: tournament.id,
        id: removing.id,
      })
      toast({
        title: result ? 'Forfait enregistré' : 'Inscription retirée',
        description: removing.fighter.full_name,
        tone: 'success',
      })
    } catch (error) {
      notify(error, 'Retrait impossible')
    }
  }

  if (list.length === 0)
    return (
      <p className="text-sm text-chalk-muted">
        Aucun combattant de votre club n’est inscrit à ce tournoi.
      </p>
    )

  return (
    <>
      <ul aria-label="Mes inscriptions" className="flex flex-col gap-2">
        {list.map((registration) => {
          const active = ACTIVE.includes(registration.status)
          const canEdit = can.register && registration.status === 'registered'
          const canRemove = can.removal && active
          return (
            <li
              key={registration.id}
              className="glass-inset flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-chalk">
                    {registration.fighter.full_name}
                  </span>
                  <StatusBadge
                    type="registration"
                    status={registration.status}
                    size="sm"
                  />
                </p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-chalk-muted">
                  <CategoryName
                    category={registration.category}
                    className="text-sm"
                  />
                  <span className="tabular-nums">
                    déclaré{' '}
                    {formatPreciseWeight(registration.declared_weight_kg)}
                  </span>
                  {registration.weighed_weight_kg !== null && (
                    <span className="tabular-nums">
                      pesé {formatPreciseWeight(registration.weighed_weight_kg)}
                    </span>
                  )}
                </p>
                {registration.weight_check && (
                  <WeightCheckBadges registration={registration} />
                )}
              </div>
              {(canEdit || canRemove) && (
                <div className="flex flex-wrap gap-2">
                  {canEdit && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Weight}
                      onClick={() => setEditing(registration)}
                    >
                      Modifier le poids
                    </Button>
                  )}
                  {canRemove && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={UserMinus}
                      onClick={() => setRemoving(registration)}
                    >
                      {can.removal === 'delete'
                        ? 'Retirer'
                        : 'Déclarer forfait'}
                    </Button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <WeightDialog
        registration={editing}
        onClose={() => setEditing(null)}
        onSubmit={async (weight) => {
          const updated = await update.mutateAsync({
            tournamentId: tournament.id,
            id: editing.id,
            weight,
          })
          toast({
            title: 'Poids déclaré enregistré',
            description: `${updated.fighter.full_name} : ${updated.category?.name ?? 'sans catégorie'}.`,
            tone: 'success',
          })
        }}
      />
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={confirmRemove}
        title={
          removing
            ? can.removal === 'delete'
              ? `Retirer ${removing.fighter.full_name} ?`
              : `Déclarer ${removing.fighter.full_name} forfait ?`
            : ''
        }
        description={
          can.removal === 'delete'
            ? 'L’inscription est supprimée. Vous pourrez l’inscrire de nouveau tant que les inscriptions sont ouvertes.'
            : 'Les inscriptions sont clôturées : l’inscription passe en forfait, seul l’organisateur peut la réintégrer.'
        }
        confirmLabel={can.removal === 'delete' ? 'Retirer' : 'Déclarer forfait'}
      />
    </>
  )
}

function Categories({ categories }) {
  const groups = groupCategories(categories)
  if (groups.length === 0)
    return (
      <p className="text-sm text-chalk-muted">
        Aucune catégorie pour l’instant.
      </p>
    )
  return (
    <div className="flex flex-col gap-2">
      {groups.map((group) => {
        const mine = group.items.reduce((sum, c) => sum + c.counts.mine, 0)
        const total = group.items.reduce((sum, c) => sum + c.counts.active, 0)
        return (
          <details
            key={group.key}
            open={mine > 0}
            className="group glass-inset overflow-hidden"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 select-none">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium text-chalk">{group.title}</span>
                <span className="text-sm text-chalk-muted">{group.ages}</span>
              </span>
              <span className="flex items-center gap-3 text-sm text-chalk-muted tabular-nums">
                {mine > 0 && (
                  <Badge tone="bright" size="sm">
                    {plural(mine, 'des vôtres', 'des vôtres')}
                  </Badge>
                )}
                {plural(total, 'inscrit')}
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 transition-transform group-open:rotate-180"
                />
              </span>
            </summary>
            <ul className="divide-y divide-hairline border-t border-hairline">
              {group.items.map((category) => (
                <li
                  key={category.id}
                  className="flex items-center gap-4 px-4 py-2.5"
                >
                  <span className="w-24 shrink-0 font-fight text-xl text-chalk tabular-nums">
                    {category.weight_label}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-chalk-muted">
                    {category.name}
                  </span>
                  <span className="text-sm text-chalk tabular-nums">
                    {plural(category.counts.active, 'inscrit')}
                  </span>
                  {category.counts.mine > 0 && (
                    <span className="text-xs text-chalk-muted tabular-nums">
                      dont {category.counts.mine} à vous
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )
      })}
    </div>
  )
}

/** Coach: one published tournament, their club's registrations, registering more. */
export function CoachTournamentPage() {
  const { id } = useParams()
  const now = useNow()
  const query = useCoachTournament(id)
  const [composing, setComposing] = useState(false)
  const tournament = query.data

  if (query.isPending)
    return (
      <GlassPanel className="flex justify-center p-12">
        <Spinner label="Chargement du tournoi…" />
      </GlassPanel>
    )

  if (query.isError)
    return (
      <GlassPanel>
        <EmptyState
          icon={SearchX}
          title="Tournoi introuvable"
          description="Ce tournoi n’existe pas ou n’est pas encore publié."
          action={
            <Button variant="secondary" icon={ArrowLeft} to="/app/tournois">
              Retour aux tournois
            </Button>
          }
        />
      </GlassPanel>
    )

  return (
    <>
      <PageHeader
        title={tournament.name}
        meta={
          <>
            <TournamentStamp
              status={tournament.status}
              label={tournament.status_label}
              size="md"
            />
            <Badge size="sm">{tournament.discipline_label}</Badge>
          </>
        }
        description={`${[tournament.venue, tournament.city].filter(Boolean).join(', ')}, ${formatDateRange(tournament.starts_on, tournament.ends_on)}`}
        actions={
          <Button variant="ghost" icon={ArrowLeft} to="/app/tournois">
            Tournois
          </Button>
        }
        primaryAction={
          tournament.can.register && !composing
            ? {
                label: 'Inscrire des fighters',
                icon: UserPlus,
                onClick: () => setComposing(true),
              }
            : undefined
        }
      />

      <GlassPanel
        as="section"
        aria-labelledby="inscriptions-club"
        className="flex flex-col gap-4 p-5 sm:p-6"
      >
        <Reveal className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h2 id="inscriptions-club" className="text-lg text-chalk">
              Vos inscriptions{' '}
              <span className="text-chalk-muted tabular-nums">
                ({tournament.my_registrations_count})
              </span>
            </h2>
            <p className="text-sm text-chalk">
              <Deadline tournament={tournament} now={now} />
            </p>
          </div>
        </Reveal>
        <Reveal className="flex flex-col gap-4">
          {!tournament.can.register && (
            <RegistrationClosed tournament={tournament} />
          )}
          {tournament.can.register && composing && (
            <section
              aria-labelledby="inscrire"
              className="glass-inset flex flex-col gap-4 p-4 sm:p-5"
            >
              <div className="flex flex-col gap-1">
                <h3 id="inscrire" className="text-lg text-chalk">
                  Inscrire des fighters
                </h3>
                <p className="text-sm text-chalk-muted">
                  La catégorie dépend du sexe, de l’âge au{' '}
                  {formatDateRange(tournament.starts_on)} et du poids déclaré.
                </p>
              </div>
              <RegistrationComposer
                scope="coach"
                tournament={tournament}
                onClose={() => setComposing(false)}
              />
            </section>
          )}
          <MyRegistrations tournament={tournament} />
        </Reveal>
      </GlassPanel>

      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
        <GlassPanel
          as="section"
          aria-labelledby="categories"
          className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-2"
        >
          <Reveal className="flex items-baseline justify-between gap-3">
            <h2 id="categories" className="text-lg text-chalk">
              Catégories
            </h2>
            <p className="text-sm text-chalk-muted tabular-nums">
              {plural(tournament.counts.registrations.active, 'inscrit')}, tous
              clubs
            </p>
          </Reveal>
          <Reveal>
            <Categories categories={tournament.categories} />
          </Reveal>
        </GlassPanel>
        <GlassPanel
          as="section"
          aria-labelledby="infos"
          className="flex flex-col gap-4 p-5 sm:p-6"
        >
          <Reveal as="h2" id="infos" className="text-lg text-chalk">
            Infos pratiques
          </Reveal>
          <Reveal as="dl" className="flex flex-col gap-3 text-sm">
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs text-chalk-muted">Dates</dt>
              <dd className="text-chalk">
                {formatDateRange(tournament.starts_on, tournament.ends_on)}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs text-chalk-muted">Lieu</dt>
              <dd className="text-chalk">
                {[tournament.venue, tournament.city].filter(Boolean).join(', ')}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs text-chalk-muted">Tolérance de pesée</dt>
              <dd className="text-chalk">
                {tournament.weigh_in_tolerance_kg > 0
                  ? `${formatPreciseWeight(tournament.weigh_in_tolerance_kg)} au-dessus de la limite de la catégorie`
                  : 'Aucune : la limite de la catégorie est stricte'}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs text-chalk-muted">Clubs inscrits</dt>
              <dd className="text-chalk tabular-nums">
                {tournament.counts.clubs}
              </dd>
            </div>
            {tournament.description && (
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-chalk-muted">Description</dt>
                <dd className="whitespace-pre-line text-chalk">
                  {tournament.description}
                </dd>
              </div>
            )}
          </Reveal>
        </GlassPanel>
      </div>
    </>
  )
}
