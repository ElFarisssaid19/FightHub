import { Check, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../../../components/ui/Button'
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog'
import { useToast } from '../../../../components/ui/useToast'
import {
  useDeleteTournament,
  useTransitionTournament,
} from '../../../../features/tournaments/useTournaments'
import { cn } from '../../../../lib/cn'
import {
  TOURNAMENT_STATUS,
  TOURNAMENT_WORKFLOW,
  TRANSITION_EFFECTS,
} from '../../../../lib/domain'
import {
  formatDateRange,
  formatDateTime,
  formatNumber,
  formatPreciseWeight,
} from '../../../../lib/format'
import { Deadline } from '../shared'
import { useErrorToast, useNow } from '../tournamentUtils'

const ORDER = TOURNAMENT_WORKFLOW.map((step) => step.status)

/**
 * The whole workflow as a track of rounds: done, current (white), to come,
 * and the Phase 5 and 6 steps dimmed with when they arrive.
 */
export function WorkflowStepper({ status }) {
  const current = ORDER.indexOf(status)
  return (
    <ol
      aria-label="Étapes du tournoi"
      className="grid grid-cols-1 gap-x-1.5 gap-y-3 sm:grid-cols-4 lg:grid-cols-7"
    >
      {TOURNAMENT_WORKFLOW.map((step, index) => {
        const state =
          index < current ? 'done' : index === current ? 'current' : 'next'
        return (
          <li
            key={step.status}
            aria-current={state === 'current' ? 'step' : undefined}
            className="flex items-start gap-3 sm:flex-col sm:gap-2"
          >
            <span
              aria-hidden="true"
              className={cn(
                'mt-1.5 h-1.5 w-8 shrink-0 rounded-full sm:mt-0 sm:w-full',
                state === 'done' && 'bg-chalk/60',
                state === 'current' && 'bg-chalk shadow-drop',
                state === 'next' &&
                  (step.later
                    ? 'border border-dashed border-hairline-strong'
                    : 'bg-hairline-strong'),
              )}
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span
                className={cn(
                  'flex items-center gap-1.5 text-sm',
                  state === 'current'
                    ? 'font-semibold text-chalk'
                    : state === 'done'
                      ? 'text-chalk'
                      : 'text-chalk-muted',
                )}
              >
                {state === 'done' && (
                  <Check aria-hidden="true" className="size-3.5" />
                )}
                {TOURNAMENT_STATUS[step.status].label}
              </span>
              <span className="text-xs text-chalk-muted">
                {state === 'current' && 'Statut actuel'}
                {state === 'done' && <span className="sr-only">Terminé</span>}
                {state === 'next' && step.later && `Bientôt (${step.later})`}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function Transitions({ tournament }) {
  const { toast } = useToast()
  const notify = useErrorToast()
  const transition = useTransitionTournament()
  const [pending, setPending] = useState(null)
  const current = ORDER.indexOf(tournament.status)

  if (tournament.transitions.length === 0) {
    return (
      <p className="text-sm text-chalk-muted">
        La suite (tirage au sort, combats, résultats) arrive avec les phases 5
        et 6.
      </p>
    )
  }

  async function confirm() {
    try {
      const updated = await transition.mutateAsync({
        id: tournament.id,
        status: pending.to,
      })
      toast({
        title: `Statut : ${updated.status_label}`,
        description: tournament.name,
        tone: 'success',
      })
    } catch (error) {
      notify(error, 'Changement de statut impossible')
    }
  }

  return (
    <>
      <ul className="flex flex-col gap-3">
        {tournament.transitions.map((entry) => {
          const forward = ORDER.indexOf(entry.to) > current
          return (
            <li
              key={entry.to}
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
            >
              <Button
                variant={forward ? 'primary' : 'secondary'}
                disabled={!entry.allowed}
                aria-describedby={
                  entry.allowed ? undefined : `raison-${entry.to}`
                }
                onClick={() => setPending(entry)}
                className="self-start"
              >
                {entry.label}
              </Button>
              {!entry.allowed && (
                <p
                  id={`raison-${entry.to}`}
                  className="text-sm text-warning-text"
                >
                  {entry.reason}
                </p>
              )}
            </li>
          )
        })}
      </ul>
      <ConfirmDialog
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        onConfirm={confirm}
        title={pending ? `${pending.label} ?` : ''}
        description={
          pending
            ? TRANSITION_EFFECTS[`${tournament.status}>${pending.to}`]
            : undefined
        }
        confirmLabel={pending?.label ?? 'Confirmer'}
        tone="primary"
      />
    </>
  )
}

function Figures({ tournament }) {
  const r = tournament.counts.registrations
  const figures = [
    { label: 'Inscrits actifs', value: r.active },
    { label: 'À peser', value: r.registered },
    { label: 'Pesés', value: r.weighed_in },
    { label: 'Forfaits', value: r.withdrawn },
    { label: 'Disqualifiés', value: r.disqualified },
    {
      label: 'Sans catégorie',
      value: r.without_category,
      warn: r.without_category > 0,
      to: `/app/tournois/${tournament.id}?onglet=inscriptions&category_id=none`,
    },
    { label: 'Clubs', value: tournament.counts.clubs },
    { label: 'Catégories', value: tournament.counts.categories },
  ]
  return (
    <dl className="glass-inset grid grid-cols-2 overflow-hidden sm:grid-cols-4">
      {figures.map((figure) => {
        const body = (
          <>
            <dt className="text-xs text-chalk-muted">{figure.label}</dt>
            <dd
              className={cn(
                'font-fight text-4xl tabular-nums',
                figure.warn ? 'text-warning-text' : 'text-chalk',
              )}
            >
              {formatNumber(figure.value)}
            </dd>
          </>
        )
        return (
          <div
            key={figure.label}
            className="border-r border-b border-hairline p-4 [&:nth-child(2n)]:border-r-0 sm:[&:nth-child(2n)]:border-r sm:[&:nth-child(4n)]:border-r-0"
          >
            {figure.to && figure.value > 0 ? (
              <Link
                to={figure.to}
                className="flex flex-col gap-1 rounded-xs hover:underline"
              >
                {body}
              </Link>
            ) : (
              <div className="flex flex-col gap-1">{body}</div>
            )}
          </div>
        )
      })}
    </dl>
  )
}

function Details({ tournament, now }) {
  const rows = [
    ['Discipline', tournament.discipline_label],
    ['Dates', formatDateRange(tournament.starts_on, tournament.ends_on)],
    ['Lieu', [tournament.venue, tournament.city].filter(Boolean).join(', ')],
    [
      'Inscriptions',
      <Deadline key="deadline" tournament={tournament} now={now} />,
    ],
    [
      'Tolérance de pesée',
      tournament.weigh_in_tolerance_kg > 0
        ? `${formatPreciseWeight(tournament.weigh_in_tolerance_kg)} sur la limite haute`
        : 'Aucune',
    ],
    [
      'Créé par',
      `${tournament.creator?.name ?? '—'}, le ${formatDateTime(tournament.created_at)}`,
    ],
  ]
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col gap-1">
          <dt className="text-xs text-chalk-muted">{label}</dt>
          <dd className="text-sm text-chalk">{value}</dd>
        </div>
      ))}
      {tournament.description && (
        <div className="flex flex-col gap-1 sm:col-span-2">
          <dt className="text-xs text-chalk-muted">Description</dt>
          <dd className="text-sm whitespace-pre-line text-chalk">
            {tournament.description}
          </dd>
        </div>
      )}
    </dl>
  )
}

function DeleteTournament({ tournament }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const notify = useErrorToast()
  const remove = useDeleteTournament()
  const [open, setOpen] = useState(false)

  async function confirm() {
    try {
      await remove.mutateAsync(tournament.id)
      toast({
        title: 'Tournoi supprimé',
        description: tournament.name,
        tone: 'success',
      })
      navigate('/app/tournois')
    } catch (error) {
      notify(error, 'Suppression impossible')
    }
  }

  return (
    <>
      <Button variant="ghost" icon={Trash2} onClick={() => setOpen(true)}>
        Supprimer le brouillon
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        title={`Supprimer ${tournament.name} ?`}
        description="Le tournoi et ses catégories sont supprimés définitivement. Seul un brouillon peut l’être."
        confirmLabel="Supprimer"
      />
    </>
  )
}

/** Aperçu: where the tournament stands and what can happen next. */
export function OverviewTab({ tournament }) {
  const now = useNow()
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="etapes" className="flex flex-col gap-4">
        <h2 id="etapes" className="text-lg text-chalk">
          Étapes
        </h2>
        <WorkflowStepper status={tournament.status} />
      </section>

      <section
        aria-labelledby="statut-suivant"
        className="glass-inset flex flex-col gap-3 p-4 sm:p-5"
      >
        <h2 id="statut-suivant" className="text-base font-medium text-chalk">
          Changer de statut
        </h2>
        <Transitions tournament={tournament} />
      </section>

      <section aria-labelledby="chiffres" className="flex flex-col gap-3">
        <h2 id="chiffres" className="text-lg text-chalk">
          Chiffres
        </h2>
        <Figures tournament={tournament} />
      </section>

      <section aria-labelledby="details" className="flex flex-col gap-4">
        <h2 id="details" className="text-lg text-chalk">
          Détails
        </h2>
        <Details tournament={tournament} now={now} />
      </section>

      {tournament.can.delete && (
        <div className="border-t border-hairline pt-4">
          <DeleteTournament tournament={tournament} />
        </div>
      )}
    </div>
  )
}
