import { CalendarDays, Hash, MapPin, Shield } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { SegmentedControl } from '../../../components/ui/SegmentedControl'
import { Select } from '../../../components/ui/Select'
import { useToast } from '../../../components/ui/useToast'
import {
  useClubOptions,
  useGenerateInviteCodes,
} from '../../../features/invite-codes/useInviteCodes'
import {
  compactErrors,
  requiredError,
  useFormState,
} from '../../../hooks/useFormState'
import { errorMessage } from '../../../lib/api'
import { isoDateFromToday } from '../../../lib/format'
import { FormAlert } from '../../auth/AuthCard'
import { GeneratedCodes } from './GeneratedCodes'

const CLUB_MODES = [
  { value: 'existing', label: 'Club existant' },
  { value: 'new', label: 'Nouveau club' },
]

const EXPIRY_OPTIONS = [
  { value: 'none', label: 'Aucune' },
  { value: '7', label: '7 jours' },
  { value: '30', label: '30 jours' },
  { value: 'date', label: 'Date' },
]

const INITIAL = {
  clubMode: 'existing',
  clubId: '',
  clubName: '',
  clubCity: '',
  quantity: '1',
  expiry: '30',
  date: '',
}

/** API field names to form field names. */
const SERVER_FIELDS = {
  club_id: 'clubId',
  new_club: 'clubName',
  'new_club.name': 'clubName',
  'new_club.city': 'clubCity',
  quantity: 'quantity',
  expires_at: 'date',
}

function expiresAt({ expiry, date }) {
  if (expiry === 'none') return null
  if (expiry === 'date') return date
  return isoDateFromToday(Number(expiry))
}

function validate(values) {
  const quantity = Number(values.quantity)
  return compactErrors({
    clubId:
      values.clubMode === 'existing'
        ? requiredError(values.clubId, 'Choisissez le club du coach.')
        : null,
    clubName:
      values.clubMode === 'new'
        ? requiredError(values.clubName, 'Saisissez le nom du club.')
        : null,
    clubCity:
      values.clubMode === 'new'
        ? requiredError(values.clubCity, 'Saisissez la ville du club.')
        : null,
    quantity:
      !Number.isInteger(quantity) || quantity < 1 || quantity > 20
        ? 'Entre 1 et 20 codes à la fois.'
        : null,
    date:
      values.expiry === 'date'
        ? !values.date
          ? 'Choisissez la date d’expiration.'
          : values.date < isoDateFromToday(0)
            ? 'La date doit être aujourd’hui ou plus tard.'
            : null
        : null,
  })
}

function GenerateForm({ onGenerated, onCancel, defaultClubId }) {
  const clubs = useClubOptions()
  const generate = useGenerateInviteCodes()
  const [alert, setAlert] = useState(null)
  const { values, setValue, errors, setErrors, field } = useFormState(
    defaultClubId ? { ...INITIAL, clubId: String(defaultClubId) } : INITIAL,
  )
  const clubOptions = (clubs.data ?? []).map((club) => ({
    value: String(club.id),
    label: `${club.name} (${club.city})`,
  }))
  const noClubs = clubs.isSuccess && clubOptions.length === 0
  const clubMode = noClubs ? 'new' : values.clubMode

  function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const current = { ...values, clubMode }
    const clientErrors = validate(current)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    generate.mutate(
      {
        ...(clubMode === 'existing'
          ? { club_id: Number(values.clubId) }
          : {
              new_club: {
                name: values.clubName.trim(),
                city: values.clubCity.trim(),
              },
            }),
        quantity: Number(values.quantity),
        expires_at: expiresAt(values),
      },
      {
        onSuccess: onGenerated,
        onError: (error) => {
          if (error.fieldErrors) {
            setErrors(
              Object.fromEntries(
                Object.entries(error.fieldErrors).map(([key, message]) => [
                  SERVER_FIELDS[key] ?? key,
                  message,
                ]),
              ),
            )
          } else if (error.response?.status !== 429) {
            setAlert(errorMessage(error, 'Génération impossible. Réessayez.'))
          }
        },
      },
    )
  }

  return (
    <form
      id="generer-codes"
      noValidate
      aria-label="Générer des codes"
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 pb-4"
    >
      <FormAlert>{alert}</FormAlert>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 px-1 text-sm font-medium text-chalk">
          Club du coach
        </legend>
        {!noClubs && (
          <SegmentedControl
            label="Club du coach"
            options={CLUB_MODES}
            value={clubMode}
            onChange={(mode) => {
              setValue('clubMode', mode)
              setErrors({})
            }}
            className="self-start"
          />
        )}
        {clubMode === 'existing' ? (
          <FormField label="Club" error={errors.clubId} required>
            <Select
              options={clubOptions}
              placeholder={
                clubs.isPending ? 'Chargement des clubs…' : 'Choisir un club'
              }
              disabled={clubs.isPending}
              {...field('clubId')}
            />
          </FormField>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Nom du club" error={errors.clubName} required>
              <Input
                icon={Shield}
                placeholder="Atlas Fight Club"
                autoComplete="off"
                {...field('clubName')}
              />
            </FormField>
            <FormField label="Ville" error={errors.clubCity} required>
              <Input
                icon={MapPin}
                placeholder="Marrakech"
                autoComplete="off"
                {...field('clubCity')}
              />
            </FormField>
          </div>
        )}
        {clubs.isError && (
          <p className="px-1 text-xs text-danger-text">
            Liste des clubs indisponible : créez le club ou réessayez plus tard.
          </p>
        )}
      </fieldset>

      <FormField
        label="Nombre de codes"
        hint="Un code par coach à inviter, 20 au maximum."
        error={errors.quantity}
        required
      >
        <Input
          type="number"
          icon={Hash}
          min={1}
          max={20}
          inputMode="numeric"
          className="max-w-40"
          {...field('quantity')}
        />
      </FormField>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 px-1 text-sm font-medium text-chalk">
          Expiration
        </legend>
        <SegmentedControl
          label="Expiration"
          options={EXPIRY_OPTIONS}
          value={values.expiry}
          onChange={(expiry) => setValue('expiry', expiry)}
          className="self-start"
        />
        {values.expiry === 'date' && (
          <FormField
            label="Valable jusqu’au"
            hint="Le code expire à la fin de cette journée."
            error={errors.date}
            required
          >
            <Input
              type="date"
              icon={CalendarDays}
              min={isoDateFromToday(0)}
              className="max-w-56"
              {...field('date')}
            />
          </FormField>
        )}
      </fieldset>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" loading={generate.isPending}>
          Générer
        </Button>
      </div>
    </form>
  )
}

/**
 * Generate codes for an existing club or a new one (name + city), then show
 * them with copy and WhatsApp actions.
 *
 * `defaultClubId` preselects an existing club (shortcut from a club's page).
 *
 * @param {{ open: boolean, onClose: () => void, defaultClubId?: number }} props
 */
export function GenerateCodesModal({ open, onClose, defaultClubId }) {
  const { toast } = useToast()
  const [generated, setGenerated] = useState(null)

  function close() {
    onClose()
    setGenerated(null)
  }

  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      title={generated ? 'Codes générés' : 'Générer des codes'}
      description={
        generated
          ? 'Envoyez chaque code au coach concerné.'
          : 'Chaque code permet à un coach de créer son compte dans le club choisi.'
      }
      footer={
        generated ? (
          <Button variant="secondary" onClick={close}>
            Terminer
          </Button>
        ) : undefined
      }
    >
      {generated ? (
        <GeneratedCodes codes={generated} />
      ) : (
        <GenerateForm
          defaultClubId={defaultClubId}
          onCancel={close}
          onGenerated={(codes) => {
            setGenerated(codes)
            toast({
              title:
                codes.length > 1
                  ? `${codes.length} codes générés`
                  : 'Code généré',
              tone: 'success',
            })
          }}
        />
      )}
    </Modal>
  )
}
