import { ArrowLeft, Lock, SearchX } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { FormField } from '../../../components/ui/FormField'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { Input } from '../../../components/ui/Input'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Select } from '../../../components/ui/Select'
import { Spinner } from '../../../components/ui/Spinner'
import { Textarea } from '../../../components/ui/Textarea'
import { useToast } from '../../../components/ui/useToast'
import {
  useAdminTournament,
  useCreateTournament,
  useUpdateTournament,
} from '../../../features/tournaments/useTournaments'
import { useFormState } from '../../../hooks/useFormState'
import { errorMessage } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import { DISCIPLINE } from '../../../lib/domain'
import { weightToInput } from '../../../lib/format'
import { FormAlert } from '../../auth/AuthCard'
import { reassignmentSummary } from './tournamentUtils'

const DISCIPLINE_OPTIONS = Object.entries(DISCIPLINE).map(([value, label]) => ({
  value,
  label,
}))

const EMPTY = {
  name: '',
  discipline: '',
  city: '',
  venue: '',
  starts_on: '',
  ends_on: '',
  registration_deadline: '',
  weigh_in_tolerance_kg: '0',
  description: '',
}

/** Form values from a TournamentResource (the deadline is Casablanca time). */
function tournamentToValues(tournament) {
  return {
    name: tournament.name,
    discipline: tournament.discipline,
    city: tournament.city,
    venue: tournament.venue ?? '',
    starts_on: tournament.starts_on,
    ends_on: tournament.ends_on ?? '',
    registration_deadline: tournament.registration_deadline?.slice(0, 16) ?? '',
    weigh_in_tolerance_kg: weightToInput(tournament.weigh_in_tolerance_kg),
    description: tournament.description ?? '',
  }
}

/** The whole form, every time (PUT is a full replacement). */
function toPayload(values) {
  const trimmed = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, value.trim()]),
  )
  return {
    ...trimmed,
    venue: trimmed.venue || null,
    ends_on: trimmed.ends_on || null,
    registration_deadline: trimmed.registration_deadline || null,
    description: trimmed.description || null,
  }
}

function validate(values) {
  const errors = {}
  if (values.name.trim().length < 3)
    errors.name = 'Donnez un nom d’au moins 3 caractères.'
  if (!values.discipline) errors.discipline = 'Choisissez une discipline.'
  if (values.city.trim().length < 2) errors.city = 'Saisissez la ville.'
  if (!values.starts_on) errors.starts_on = 'Choisissez la date de début.'
  return errors
}

function TournamentForm({ tournament }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const create = useCreateTournament()
  const update = useUpdateTournament()
  const [alert, setAlert] = useState(null)
  const { values, errors, setErrors, field } = useFormState(
    tournament ? tournamentToValues(tournament) : EMPTY,
  )
  // Dates, discipline, deadline and tolerance lock once the weigh-in starts.
  const locked = Boolean(tournament && !tournament.can.update_schedule)

  async function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setAlert('Vérifiez les champs signalés.')
      return
    }

    try {
      if (!tournament) {
        const created = await create.mutateAsync(toPayload(values))
        toast({
          title: 'Tournoi créé en brouillon',
          description: 'Ajoutez ses catégories, puis ouvrez les inscriptions.',
          tone: 'success',
        })
        navigate(`/app/tournois/${created.id}?onglet=categories`)
        return
      }
      const { reassignment } = await update.mutateAsync({
        id: tournament.id,
        payload: toPayload(values),
      })
      toast({
        title: 'Tournoi enregistré',
        description: reassignment
          ? `Nouvelle date de début : ${reassignmentSummary(reassignment)}`
          : undefined,
        tone: 'success',
      })
      navigate(`/app/tournois/${tournament.id}`, {
        state: reassignment?.changes.length ? { reassignment } : undefined,
      })
    } catch (error) {
      if (error.fieldErrors) {
        setErrors(error.fieldErrors)
        setAlert('Vérifiez les champs signalés.')
      } else if (error.response?.status !== 429) {
        setAlert(errorMessage(error, 'Enregistrement impossible. Réessayez.'))
      }
    }
  }

  const lockedProps = {
    disabled: locked,
    'aria-describedby': locked ? 'verrou-calendrier' : undefined,
  }

  return (
    <GlassPanel
      as="section"
      aria-label="Fiche du tournoi"
      className="p-5 sm:p-8"
    >
      <Reveal>
        <form
          noValidate
          aria-label={tournament ? 'Modifier le tournoi' : 'Nouveau tournoi'}
          onSubmit={handleSubmit}
          className="flex flex-col gap-8"
        >
          <FormAlert>{alert}</FormAlert>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-4 text-lg text-chalk">L’événement</legend>
            <FormField label="Nom du tournoi" error={errors.name} required>
              <Input autoComplete="off" {...field('name')} />
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Ville" error={errors.city} required>
                <Input autoComplete="off" {...field('city')} />
              </FormField>
              <FormField label="Lieu" hint="Facultatif." error={errors.venue}>
                <Input
                  autoComplete="off"
                  placeholder="Salle omnisports municipale"
                  {...field('venue')}
                />
              </FormField>
            </div>
            <FormField
              label="Description"
              hint="Facultatif, 5000 caractères au maximum."
              error={errors.description}
            >
              <Textarea maxLength={5000} {...field('description')} />
            </FormField>
          </fieldset>

          <fieldset
            className={cn('flex flex-col gap-4', locked && 'rounded-sm')}
          >
            <legend className="mb-4 flex items-center gap-2 text-lg text-chalk">
              Calendrier et règles
              {locked && (
                <Lock aria-hidden="true" className="size-4 text-chalk-muted" />
              )}
            </legend>
            {locked && (
              <p
                id="verrou-calendrier"
                className="glass-inset flex items-start gap-2.5 px-4 py-3 text-sm text-chalk-muted"
              >
                <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                La pesée a commencé : les dates, la discipline, la date limite
                et la tolérance sont verrouillées. Le nom, la ville, le lieu et
                la description restent modifiables.
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Discipline" error={errors.discipline} required>
                <Select
                  options={DISCIPLINE_OPTIONS}
                  placeholder="Choisir une discipline"
                  {...field('discipline')}
                  {...lockedProps}
                />
              </FormField>
              <FormField
                label="Tolérance de pesée (kg)"
                hint="Ajoutée à la limite haute de chaque catégorie, de 0 à 5 kg."
                error={errors.weigh_in_tolerance_kg}
              >
                <Input
                  inputMode="decimal"
                  placeholder="0,5"
                  autoComplete="off"
                  {...field('weigh_in_tolerance_kg')}
                  {...lockedProps}
                />
              </FormField>
              <FormField
                label="Date de début"
                hint="L’âge des combattants se compte à cette date."
                error={errors.starts_on}
                required
              >
                <Input type="date" {...field('starts_on')} {...lockedProps} />
              </FormField>
              <FormField
                label="Date de fin"
                hint="Facultatif, pour un tournoi sur plusieurs jours."
                error={errors.ends_on}
              >
                <Input
                  type="date"
                  min={values.starts_on || undefined}
                  {...field('ends_on')}
                  {...lockedProps}
                />
              </FormField>
              <FormField
                label="Date limite d’inscription (heure de Casablanca)"
                hint="Facultatif. Après cette date, les coachs ne peuvent plus inscrire ; vous clôturez à la main."
                error={errors.registration_deadline}
                className="sm:col-span-2"
              >
                <Input
                  type="datetime-local"
                  className="sm:max-w-xs"
                  {...field('registration_deadline')}
                  {...lockedProps}
                />
              </FormField>
            </div>
          </fieldset>

          <div className="flex flex-col-reverse gap-2 border-t border-hairline pt-6 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() =>
                navigate(
                  tournament
                    ? `/app/tournois/${tournament.id}`
                    : '/app/tournois',
                )
              }
            >
              Annuler
            </Button>
            <Button
              type="submit"
              loading={create.isPending || update.isPending}
            >
              {tournament ? 'Enregistrer le tournoi' : 'Créer le tournoi'}
            </Button>
          </div>
        </form>
      </Reveal>
    </GlassPanel>
  )
}

/** /app/tournois/nouveau and /app/tournois/:id/modifier (super admin). */
export function TournamentFormPage() {
  const { id } = useParams()
  const tournament = useAdminTournament(id)

  if (!id) {
    return (
      <>
        <PageHeader
          title="Nouveau tournoi"
          description="Il est créé en brouillon : invisible pour les coachs tant que vous n’ouvrez pas les inscriptions."
          actions={
            <Button variant="ghost" icon={ArrowLeft} to="/app/tournois">
              Retour aux tournois
            </Button>
          }
        />
        <TournamentForm />
      </>
    )
  }

  let content
  if (tournament.isPending) {
    content = (
      <GlassPanel className="flex justify-center p-10">
        <Spinner label="Chargement du tournoi…" />
      </GlassPanel>
    )
  } else if (tournament.isError) {
    content = (
      <GlassPanel>
        <EmptyState
          icon={SearchX}
          title="Tournoi introuvable"
          description="Ce tournoi n’existe pas ou a été supprimé."
          action={
            <Button variant="secondary" to="/app/tournois">
              Retour aux tournois
            </Button>
          }
        />
      </GlassPanel>
    )
  } else {
    content = (
      <TournamentForm key={tournament.data.id} tournament={tournament.data} />
    )
  }

  return (
    <>
      <PageHeader
        title={
          tournament.data
            ? `Modifier ${tournament.data.name}`
            : 'Modifier le tournoi'
        }
        actions={
          <Button variant="ghost" icon={ArrowLeft} to={`/app/tournois/${id}`}>
            Retour au tournoi
          </Button>
        }
      />
      {content}
    </>
  )
}
