import { ArrowLeft, Hash, IdCard, Ruler, SearchX, Weight } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Reveal } from '../../../components/motion/Reveal'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { FormField } from '../../../components/ui/FormField'
import { GlassPanel } from '../../../components/ui/GlassPanel'
import { Input } from '../../../components/ui/Input'
import { PageHeader } from '../../../components/ui/PageHeader'
import { SegmentedControl } from '../../../components/ui/SegmentedControl'
import { Select } from '../../../components/ui/Select'
import { Spinner } from '../../../components/ui/Spinner'
import { Textarea } from '../../../components/ui/Textarea'
import { useToast } from '../../../components/ui/useToast'
import { useCurrentUser } from '../../../features/auth/useAuth'
import {
  useCreateFighter,
  useFighter,
  useUpdateFighter,
  useUploadFighterPhoto,
} from '../../../features/fighters/useFighters'
import { useClubOptions } from '../../../features/invite-codes/useInviteCodes'
import { useFormState } from '../../../hooks/useFormState'
import { errorMessage } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import { FIGHTER_LEVEL, SEX } from '../../../lib/domain'
import {
  ageFromBirthDate,
  formatAge,
  isoDateFromToday,
} from '../../../lib/format'
import { FormAlert } from '../../auth/AuthCard'
import {
  categoryChangesText,
  EMPTY_FIGHTER,
  MAX_AGE,
  MIN_AGE,
  fighterToValues,
  validateFighter,
  valuesToPayload,
} from './fighterForm'
import { PhotoPicker } from './PhotoPicker'

const SEX_OPTIONS = Object.entries(SEX).map(([value, { label }]) => ({
  value,
  label,
}))
const LEVEL_OPTIONS = Object.entries(FIGHTER_LEVEL).map(([value, label]) => ({
  value,
  label,
}))

/** A titled group of fields inside the form slab. */
function Section({ title, children, className }) {
  return (
    <fieldset className={cn('flex flex-col gap-4', className)}>
      <legend className="mb-4 text-lg text-chalk">{title}</legend>
      {children}
    </fieldset>
  )
}

/** Live age next to the birth date (announced politely when it changes). */
function AgeReadout({ birthDate }) {
  const age = ageFromBirthDate(birthDate)
  const outOfRange = age !== null && (age < MIN_AGE || age > MAX_AGE)

  return (
    <p
      aria-live="polite"
      className={cn(
        'glass-chip inline-flex h-11 shrink-0 items-center gap-1.5 px-4 text-sm text-chalk tabular-nums',
        outOfRange && 'outline outline-danger',
      )}
    >
      {age === null ? (
        <span className="text-chalk-soft">Âge</span>
      ) : (
        <>
          <span className="sr-only">Âge aujourd’hui :</span>
          <span className="font-fight text-xl leading-none">
            {formatAge(age)}
          </span>
        </>
      )}
    </p>
  )
}

function FighterForm({ fighter, isAdmin }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const clubs = useClubOptions({ enabled: isAdmin })
  const create = useCreateFighter()
  const update = useUpdateFighter()
  const uploadPhoto = useUploadFighterPhoto()
  const [photo, setPhoto] = useState(null)
  const [alert, setAlert] = useState(null)
  const { values, setValue, errors, setErrors, field } = useFormState(
    fighter ? fighterToValues(fighter) : EMPTY_FIGHTER,
  )
  const pending = create.isPending || update.isPending || uploadPhoto.isPending
  const fullName = `${values.first_name} ${values.last_name}`.trim()

  function showServerError(error) {
    if (error.fieldErrors) {
      setErrors(error.fieldErrors)
      setAlert('Vérifiez les champs signalés.')
    } else if (error.response?.status !== 429) {
      setAlert(errorMessage(error, 'Enregistrement impossible. Réessayez.'))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const clientErrors = validateFighter(values, { withClub: isAdmin })
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) {
      setAlert('Vérifiez les champs signalés.')
      return
    }

    const payload = valuesToPayload(values, { withClub: isAdmin })
    let saved
    let categoryChanges = []
    try {
      if (fighter) {
        const result = await update.mutateAsync({ id: fighter.id, payload })
        saved = result.fighter
        categoryChanges = result.categoryChanges
      } else {
        saved = await create.mutateAsync({ payload, photo })
      }
    } catch (error) {
      showServerError(error)
      return
    }

    if (fighter && photo) {
      try {
        saved = await uploadPhoto.mutateAsync({ id: fighter.id, photo })
      } catch (error) {
        showServerError(error)
        toast({
          title: 'Fiche enregistrée, photo refusée',
          description: errorMessage(error, 'La photo n’a pas pu être envoyée.'),
          tone: 'warning',
        })
        return
      }
    }

    toast({
      title: fighter ? 'Fiche enregistrée' : 'Fighter ajouté',
      description: saved.full_name,
      tone: 'success',
    })
    if (categoryChanges.length > 0) {
      toast({
        title:
          categoryChanges.length > 1
            ? 'Catégories modifiées dans ses tournois'
            : 'Catégorie modifiée dans un tournoi',
        description: categoryChangesText(categoryChanges),
        tone: 'warning',
        duration: 12000,
      })
    }
    navigate(`/app/fighters/${saved.id}`)
  }

  const clubOptions = (clubs.data ?? []).map((club) => ({
    value: String(club.id),
    label: `${club.name} (${club.city})`,
  }))

  return (
    <GlassPanel
      as="section"
      aria-label="Fiche du combattant"
      className="p-5 sm:p-8"
    >
      <Reveal>
        <form
          noValidate
          aria-label={fighter ? 'Modifier le combattant' : 'Nouveau combattant'}
          onSubmit={handleSubmit}
          className="flex flex-col gap-8"
        >
          <FormAlert>{alert}</FormAlert>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[16rem_1fr]">
            <div className="w-full max-w-64">
              <PhotoPicker
                name={fullName}
                currentUrl={fighter?.photo_url}
                value={photo}
                onChange={(blob) => {
                  setPhoto(blob)
                  setErrors((current) => ({ ...current, photo: undefined }))
                }}
                error={errors.photo}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-8">
              <Section title="Identité">
                {isAdmin && (
                  <FormField label="Club" error={errors.club_id} required>
                    <Select
                      options={clubOptions}
                      placeholder={
                        clubs.isPending
                          ? 'Chargement des clubs…'
                          : 'Choisir un club'
                      }
                      disabled={clubs.isPending}
                      {...field('club_id')}
                    />
                  </FormField>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Prénom" error={errors.first_name} required>
                    <Input autoComplete="off" {...field('first_name')} />
                  </FormField>
                  <FormField label="Nom" error={errors.last_name} required>
                    <Input autoComplete="off" {...field('last_name')} />
                  </FormField>
                </div>
                <FormField
                  label="Date de naissance"
                  hint={`Entre ${MIN_AGE} et ${MAX_AGE} ans. Pour un tournoi, l’âge compte au premier jour.`}
                  error={errors.birth_date}
                  required
                >
                  <div className="flex items-center gap-3">
                    <Input
                      type="date"
                      max={isoDateFromToday(0)}
                      className="max-w-56 flex-1"
                      {...field('birth_date')}
                    />
                    <AgeReadout birthDate={values.birth_date} />
                  </div>
                </FormField>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 px-1 text-sm font-medium text-chalk">
                    Sexe{' '}
                    <span aria-hidden="true" className="text-chalk-soft">
                      *
                    </span>
                  </legend>
                  <SegmentedControl
                    label="Sexe"
                    options={SEX_OPTIONS}
                    value={values.sex}
                    onChange={(sex) => setValue('sex', sex)}
                    className="self-start"
                  />
                  {errors.sex && (
                    <p className="px-1 text-xs font-medium text-danger-text">
                      {errors.sex}
                    </p>
                  )}
                </fieldset>
              </Section>

              <Section title="Gabarit">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    label="Poids (kg)"
                    hint="Dernier poids connu, décimales acceptées : 62,5."
                    error={errors.weight_kg}
                    required
                  >
                    <Input
                      icon={Weight}
                      inputMode="decimal"
                      placeholder="62,5"
                      autoComplete="off"
                      {...field('weight_kg')}
                    />
                  </FormField>
                  <FormField
                    label="Taille (cm)"
                    hint="Facultatif."
                    error={errors.height_cm}
                  >
                    <Input
                      icon={Ruler}
                      type="number"
                      inputMode="numeric"
                      min={100}
                      max={230}
                      placeholder="175"
                      {...field('height_cm')}
                    />
                  </FormField>
                </div>
              </Section>

              <Section title="Pratique">
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 px-1 text-sm font-medium text-chalk">
                    Niveau{' '}
                    <span aria-hidden="true" className="text-chalk-soft">
                      *
                    </span>
                  </legend>
                  <SegmentedControl
                    label="Niveau"
                    options={LEVEL_OPTIONS}
                    value={values.level}
                    onChange={(level) => setValue('level', level)}
                    className="self-start"
                  />
                  {errors.level && (
                    <p className="px-1 text-xs font-medium text-danger-text">
                      {errors.level}
                    </p>
                  )}
                </fieldset>
                <FormField
                  label="Numéro de licence"
                  hint="Facultatif, unique pour chaque combattant."
                  error={errors.license_number}
                >
                  <Input
                    icon={IdCard}
                    autoComplete="off"
                    className="max-w-sm"
                    {...field('license_number')}
                  />
                </FormField>
                <div className="grid grid-cols-3 gap-3 sm:max-w-md">
                  {[
                    ['wins', 'Victoires'],
                    ['losses', 'Défaites'],
                    ['draws', 'Nuls'],
                  ].map(([key, label]) => (
                    <FormField key={key} label={label} error={errors[key]}>
                      <Input
                        icon={Hash}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={999}
                        {...field(key)}
                      />
                    </FormField>
                  ))}
                </div>
              </Section>

              <Section title="Notes">
                <FormField
                  label="Notes du coach"
                  hint="Garde, points forts, blessures… 2000 caractères au maximum."
                  error={errors.notes}
                >
                  <Textarea maxLength={2000} {...field('notes')} />
                </FormField>
              </Section>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-hairline pt-6 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() =>
                navigate(
                  fighter ? `/app/fighters/${fighter.id}` : '/app/fighters',
                )
              }
            >
              Annuler
            </Button>
            <Button type="submit" loading={pending}>
              {fighter ? 'Enregistrer la fiche' : 'Ajouter le fighter'}
            </Button>
          </div>
        </form>
      </Reveal>
    </GlassPanel>
  )
}

/** /app/fighters/nouveau and /app/fighters/:id/modifier. */
export function FighterFormPage() {
  const { id } = useParams()
  const user = useCurrentUser()
  const isAdmin = user?.role === 'super_admin'
  const fighter = useFighter(id)
  const editing = Boolean(id)

  if (!editing) {
    return (
      <>
        <PageHeader
          title="Nouveau fighter"
          description={
            isAdmin
              ? 'Choisissez son club, puis remplissez sa fiche.'
              : `Il rejoint ${user?.club?.name ?? 'votre club'}. Sa fiche le suivra d’un tournoi à l’autre.`
          }
          actions={
            <Button variant="ghost" icon={ArrowLeft} to="/app/fighters">
              Retour à la liste
            </Button>
          }
        />
        <FighterForm isAdmin={isAdmin} />
      </>
    )
  }

  let content
  if (fighter.isPending) {
    content = (
      <GlassPanel className="flex justify-center p-10">
        <Spinner label="Chargement de la fiche…" />
      </GlassPanel>
    )
  } else if (fighter.isError || fighter.data.archived_at) {
    const archived = fighter.data?.archived_at
    content = (
      <GlassPanel>
        <EmptyState
          icon={SearchX}
          title={archived ? 'Fiche archivée' : 'Combattant introuvable'}
          description={
            archived
              ? 'Restaurez ce combattant depuis sa fiche avant de la modifier.'
              : 'Cette fiche n’existe pas ou n’est pas dans votre club.'
          }
          action={
            <Button
              variant="secondary"
              to={archived ? `/app/fighters/${id}` : '/app/fighters'}
            >
              {archived ? 'Voir la fiche' : 'Retour à la liste'}
            </Button>
          }
        />
      </GlassPanel>
    )
  } else {
    content = (
      <FighterForm
        key={fighter.data.id}
        fighter={fighter.data}
        isAdmin={isAdmin}
      />
    )
  }

  return (
    <>
      <PageHeader
        title={
          fighter.data
            ? `Modifier ${fighter.data.full_name}`
            : 'Modifier la fiche'
        }
        actions={
          <Button variant="ghost" icon={ArrowLeft} to={`/app/fighters/${id}`}>
            Retour à la fiche
          </Button>
        }
      />
      {content}
    </>
  )
}
