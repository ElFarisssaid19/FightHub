import { MapPin, Phone, Shield } from 'lucide-react'
import { useState } from 'react'
import { LogoField } from '../../../components/clubs/LogoField'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { useToast } from '../../../components/ui/useToast'
import {
  useCreateClub,
  useUpdateClub,
  useUploadClubLogo,
} from '../../../features/clubs/useClubs'
import {
  compactErrors,
  requiredError,
  useFormState,
} from '../../../hooks/useFormState'
import { errorMessage } from '../../../lib/api'
import { FormAlert } from '../../auth/AuthCard'

const PHONE = /^0[5-7]\d{8}$/

/** "+212 6 12 34 56 78" → "0612345678" (as the API stores it). */
function normalizePhone(value) {
  return value.replace(/[\s.\-()]/g, '').replace(/^(?:\+|00)212/, '0')
}

function validate(values) {
  const phone = normalizePhone(values.phone)
  return compactErrors({
    name: requiredError(values.name, 'Saisissez le nom du club.'),
    city: requiredError(values.city, 'Saisissez la ville du club.'),
    phone:
      phone !== '' && !PHONE.test(phone)
        ? 'Le numéro de téléphone doit être un numéro marocain valide (exemple : 06 12 34 56 78).'
        : null,
  })
}

function ClubForm({ club, onSaved, onCancel }) {
  const { toast } = useToast()
  const create = useCreateClub()
  const update = useUpdateClub()
  const uploadLogo = useUploadClubLogo()
  const [logo, setLogo] = useState(null)
  const [alert, setAlert] = useState(null)
  const { values, errors, setErrors, field } = useFormState({
    name: club?.name ?? '',
    city: club?.city ?? '',
    phone: club?.phone ?? '',
  })
  const pending = create.isPending || update.isPending || uploadLogo.isPending

  async function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const clientErrors = validate(values)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    const payload = {
      name: values.name.trim(),
      city: values.city.trim(),
      phone: normalizePhone(values.phone) || null,
    }

    let saved
    try {
      saved = club
        ? await update.mutateAsync({ id: club.id, payload })
        : await create.mutateAsync(payload)
      if (logo) saved = await uploadLogo.mutateAsync({ id: saved.id, logo })
    } catch (error) {
      if (error.fieldErrors) setErrors(error.fieldErrors)
      else if (error.response?.status !== 429)
        setAlert(errorMessage(error, 'Enregistrement impossible. Réessayez.'))
      return
    }

    toast({
      title: club ? 'Salle enregistrée' : 'Salle créée',
      description: saved.name,
      tone: 'success',
    })
    onSaved(saved)
  }

  return (
    <form
      noValidate
      aria-label={club ? 'Modifier la salle' : 'Nouvelle salle'}
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 pb-4"
    >
      <FormAlert>{alert}</FormAlert>
      <LogoField
        name={values.name}
        currentUrl={club?.logo_url}
        onChange={setLogo}
        error={errors.logo}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Nom du club" error={errors.name} required>
          <Input
            icon={Shield}
            placeholder="Atlas Fight Club"
            autoComplete="off"
            {...field('name')}
          />
        </FormField>
        <FormField label="Ville" error={errors.city} required>
          <Input
            icon={MapPin}
            placeholder="Marrakech"
            autoComplete="off"
            {...field('city')}
          />
        </FormField>
      </div>
      <FormField label="Téléphone" hint="Facultatif." error={errors.phone}>
        <Input
          icon={Phone}
          type="tel"
          inputMode="tel"
          placeholder="06 12 34 56 78"
          className="sm:max-w-64"
          {...field('phone')}
        />
      </FormField>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" loading={pending}>
          {club ? 'Enregistrer' : 'Créer la salle'}
        </Button>
      </div>
    </form>
  )
}

/**
 * Create a club, or edit one (`club`): name, city, phone and logo.
 *
 * @param {{ open: boolean, onClose: () => void, club?: object | null, onSaved?: (club: object) => void }} props
 */
export function ClubFormModal({ open, onClose, club = null, onSaved }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={club ? `Modifier ${club.name}` : 'Nouvelle salle'}
      description={
        club
          ? 'Le nom et la ville sont visibles par les coachs du club.'
          : 'Ensuite, générez un code d’invitation pour son coach.'
      }
    >
      <ClubForm
        club={club}
        onCancel={onClose}
        onSaved={(saved) => {
          onSaved?.(saved)
          onClose()
        }}
      />
    </Modal>
  )
}
