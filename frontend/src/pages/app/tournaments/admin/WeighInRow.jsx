import {
  ArrowRightLeft,
  Ban,
  Check,
  RotateCcw,
  Scale,
  Undo2,
  UserX,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { StatusBadge } from '../../../../components/ui/Badge'
import { Button } from '../../../../components/ui/Button'
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog'
import { useToast } from '../../../../components/ui/useToast'
import {
  useKeepRegistration,
  useMarkAbsent,
  useMoveRegistration,
  useUndoWeigh,
  useWeigh,
  useWeighInDisqualify,
  useWeighInReinstate,
} from '../../../../features/tournaments/useTournaments'
import { cn } from '../../../../lib/cn'
import { formatPreciseWeight, weightToInput } from '../../../../lib/format'
import { CategoryName, WeightCheckBadges } from '../shared'
import { readWeight, useErrorToast } from '../tournamentUtils'

const MESSAGE_TONE = {
  within_limits: 'text-success-text',
  below_minimum: 'text-info-text',
  above_maximum: 'text-danger-text',
  no_category: 'text-warning-text',
}

/** Why a decision is pending, from `weight_check` (no API message after a reload). */
const PENDING_REASON = {
  below_minimum: 'sous la limite de sa catégorie, une décision est à prendre.',
  above_maximum:
    'au-dessus de la limite de sa catégorie, une décision est à prendre.',
  no_category: 'sans catégorie, une décision est à prendre.',
}

/** One choice of the decision, as a large tile. */
function Choice({ icon: Icon, title, detail, onClick, danger = false, busy }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn(
        'flex min-h-16 flex-1 cursor-pointer items-start gap-3 rounded-sm border px-4 py-3 text-left',
        'transition-colors duration-(--duration-fast) disabled:cursor-wait disabled:opacity-60',
        danger
          ? 'border-danger/60 hover:bg-danger/10'
          : 'border-hairline-strong hover:bg-chalk/10',
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'mt-0.5 size-5 shrink-0',
          danger ? 'text-danger' : 'text-chalk',
        )}
      />
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-chalk">{title}</span>
        <span className="text-xs text-chalk-muted">{detail}</span>
      </span>
    </button>
  )
}

/**
 * The pending decision of a weighed registration, built only from its
 * `available_decisions` and `proposed_category` (contract decision 13), so it
 * shows right after the weigh-in and after a reload alike.
 */
export function DecisionPanel({
  registration,
  autoFocus = false,
  onKeep,
  onMove,
  onDisqualify,
  onUndo,
  busy,
}) {
  const groupRef = useRef(null)
  // Right after a weigh-in, the person at the scale goes straight to the
  // first choice (not on load, where several rows may be pending).
  useEffect(() => {
    if (autoFocus) groupRef.current?.querySelector('button')?.focus()
  }, [autoFocus])
  const category = registration.category
  const proposed = registration.proposed_category
  const decisions = (registration.available_decisions ?? []).filter(
    (decision) => decision !== 'move' || proposed,
  )

  function choice(decision) {
    if (decision === 'keep')
      return (
        <Choice
          key="keep"
          icon={Check}
          title="Garder dans sa catégorie"
          detail={`Combat au-dessus de son poids, en ${category?.name ?? 'catégorie actuelle'}.`}
          onClick={onKeep}
          busy={busy}
        />
      )
    if (decision === 'move')
      return (
        <Choice
          key="move"
          icon={ArrowRightLeft}
          title={`Déplacer en ${proposed.name}`}
          detail={`Catégorie proposée : ${proposed.label}.`}
          onClick={onMove}
          busy={busy}
        />
      )
    return (
      <Choice
        key="disqualify"
        icon={Ban}
        title="Disqualifier"
        detail="Ne combattra pas dans ce tournoi."
        onClick={onDisqualify}
        danger
        busy={busy}
      />
    )
  }

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={`Décision pour ${registration.fighter.full_name}`}
      className="flex flex-col gap-2.5 border-t border-hairline pt-3"
    >
      <p className="text-sm font-medium text-chalk">Décision à prendre</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        {decisions.map((decision) => choice(decision))}
      </div>
      <Button
        variant="ghost"
        size="sm"
        icon={Undo2}
        onClick={onUndo}
        disabled={busy}
        className="self-start"
      >
        Annuler la pesée
      </Button>
    </div>
  )
}

/**
 * A registration at the scale: type the weight, Enter saves. `onDone` moves
 * the focus to the next fighter.
 */
export function WeighInRow({
  tournament,
  registration,
  registerInput,
  onDone,
}) {
  const inputRef = useRef(null)
  const { toast } = useToast()
  const notify = useErrorToast()
  const weigh = useWeigh()
  const move = useMoveRegistration()
  const keep = useKeepRegistration()
  const absent = useMarkAbsent()
  const undo = useUndoWeigh()
  const disqualify = useWeighInDisqualify()
  const reinstate = useWeighInReinstate()
  const [value, setValue] = useState(
    weightToInput(registration.weighed_weight_kg),
  )
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [confirm, setConfirm] = useState(null) // 'absent' | 'disqualify'

  const input = { tournamentId: tournament.id, id: registration.id }
  const name = registration.fighter.full_name
  const busy = [weigh, move, keep, absent, undo, disqualify, reinstate].some(
    (m) => m.isPending,
  )
  const ended =
    registration.status === 'withdrawn' ||
    registration.status === 'disqualified'
  const inputId = `pesee-${registration.id}`

  async function submitWeight(raw = value) {
    const read = readWeight(raw)
    if (read.error) {
      setError(read.error)
      return
    }
    setError(null)
    try {
      const data = await weigh.mutateAsync({ ...input, weight: read.value })
      setResult(data)
      setValue(weightToInput(data.registration.weighed_weight_kg))
      if (!data.decision_required) onDone()
    } catch (failure) {
      if (failure.fieldErrors?.weighed_weight_kg)
        setError(failure.fieldErrors.weighed_weight_kg)
      else notify(failure, `Pesée de ${name} impossible`)
    }
  }

  async function decide(mutation, extra, success) {
    try {
      const updated = await mutation.mutateAsync({ ...input, ...extra })
      setResult(null)
      toast({ title: success(updated), description: name, tone: 'success' })
      onDone()
    } catch (failure) {
      notify(failure, 'Décision impossible')
    }
  }

  async function runConfirmed() {
    if (confirm === 'absent') {
      try {
        await absent.mutateAsync(input)
        toast({
          title: 'Absent à la pesée : forfait',
          description: name,
          tone: 'success',
        })
        onDone()
      } catch (failure) {
        notify(failure, 'Action impossible')
      }
    } else {
      await decide(disqualify, {}, () => 'Disqualification enregistrée')
    }
  }

  async function undoWeigh() {
    try {
      await undo.mutateAsync(input)
      setResult(null)
      setValue('')
      toast({
        title: 'Pesée annulée',
        description: `${name} est de nouveau à peser.`,
        tone: 'success',
      })
      requestAnimationFrame(() => inputRef.current?.focus())
    } catch (failure) {
      notify(failure, 'Annulation impossible')
    }
  }

  async function reinstateRow() {
    try {
      const updated = await reinstate.mutateAsync(input)
      setValue(weightToInput(updated.weighed_weight_kg))
      toast({
        title: 'Inscription réintégrée',
        description: `${name} : ${updated.status_label}${updated.category ? `, ${updated.category.name}` : ', sans catégorie'}.${updated.decision_required ? ' Une décision est à prendre.' : ''}`,
        tone:
          updated.decision_required || !updated.category
            ? 'warning'
            : 'success',
      })
    } catch (failure) {
      notify(failure, 'Réintégration impossible')
    }
  }

  // The weigh-in mutation puts the returned registration in the cached list,
  // so the row's registration is the source of the pending decision.
  const pending = registration.decision_required && !ended

  return (
    <li
      className={cn(
        'glass-inset flex flex-col gap-3 p-3 sm:p-4',
        registration.decision_required &&
          'outline outline-1 outline-warning/50',
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-chalk">{name}</span>
            <StatusBadge
              type="registration"
              status={registration.status}
              size="sm"
            />
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-chalk-muted">
            <span>{registration.club.name}</span>
            <span aria-hidden="true">·</span>
            <CategoryName
              category={registration.category}
              className="text-sm"
            />
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              déclaré {formatPreciseWeight(registration.declared_weight_kg)}
            </span>
          </p>
          {registration.weight_check && (
            <WeightCheckBadges registration={registration} />
          )}
        </div>

        {ended ? (
          tournament.can.reinstate && (
            <Button
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              loading={reinstate.isPending}
              onClick={reinstateRow}
            >
              Réintégrer
            </Button>
          )
        ) : (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              submitWeight()
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <label htmlFor={inputId} className="sr-only">
              Poids pesé de {name} (kg)
            </label>
            <div className="relative">
              <input
                ref={(element) => {
                  inputRef.current = element
                  registerInput?.(element)
                }}
                id={inputId}
                data-weigh-input
                inputMode="decimal"
                autoComplete="off"
                enterKeyHint="next"
                placeholder="00,0"
                value={value}
                onChange={(event) => {
                  setValue(event.target.value)
                  setError(null)
                }}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? `${inputId}-erreur` : undefined}
                className={cn(
                  'h-14 w-36 rounded-field border border-hairline-strong bg-night/40 pr-11 pl-3 text-right font-fight text-3xl text-chalk tabular-nums',
                  'placeholder:text-chalk-faint focus-visible:border-chalk',
                  error && 'border-danger',
                )}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-chalk-muted"
              >
                kg
              </span>
            </div>
            <Button
              type="submit"
              variant="secondary"
              icon={Scale}
              loading={weigh.isPending}
              disabled={busy}
            >
              {registration.status === 'weighed_in' ? 'Repeser' : 'Peser'}
            </Button>
            {registration.status === 'registered' ? (
              <Button
                variant="ghost"
                size="sm"
                icon={UserX}
                disabled={busy}
                onClick={() => setConfirm('absent')}
              >
                Absent
              </Button>
            ) : (
              !result &&
              !pending && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Undo2}
                  disabled={busy}
                  onClick={undoWeigh}
                >
                  Annuler la pesée
                </Button>
              )
            )}
          </form>
        )}
      </div>

      {error && (
        <p
          id={`${inputId}-erreur`}
          className="text-xs font-medium text-danger-text sm:text-right"
        >
          {error}
        </p>
      )}

      {result ? (
        <p
          role="status"
          className={cn(
            'text-sm',
            MESSAGE_TONE[result.weight_check] ?? 'text-chalk',
          )}
        >
          {result.message}
        </p>
      ) : (
        // `message` only comes with the weigh response: after a reload the
        // line is written from the registration's fields.
        pending && (
          <p className="text-sm text-warning-text">
            Pesé {formatPreciseWeight(registration.weighed_weight_kg)} :{' '}
            {PENDING_REASON[registration.weight_check]}
          </p>
        )
      )}

      {pending && (
        <DecisionPanel
          registration={registration}
          autoFocus={Boolean(result?.decision_required)}
          busy={busy}
          onKeep={() => decide(keep, {}, () => 'Gardé dans sa catégorie')}
          onMove={() =>
            decide(
              move,
              { categoryId: registration.proposed_category.id },
              (updated) => `Déplacé en ${updated.category?.name}`,
            )
          }
          onDisqualify={() => setConfirm('disqualify')}
          onUndo={undoWeigh}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirmed}
        title={
          confirm === 'absent'
            ? `${name} absent à la pesée ?`
            : `Disqualifier ${name} ?`
        }
        description={
          confirm === 'absent'
            ? 'L’inscription passe en forfait. Vous pourrez la réintégrer jusqu’au tirage.'
            : 'L’inscription passe au statut Disqualifié, son poids de pesée est conservé. Vous pourrez la réintégrer jusqu’au tirage.'
        }
        confirmLabel={confirm === 'absent' ? 'Déclarer absent' : 'Disqualifier'}
      />
    </li>
  )
}
