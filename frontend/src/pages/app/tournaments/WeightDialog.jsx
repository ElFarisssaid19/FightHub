import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { errorMessage } from '../../../lib/api'
import { weightToInput } from '../../../lib/format'
import { FormAlert } from '../../auth/AuthCard'
import { readWeight } from './tournamentUtils'

function WeightForm({ registration, onSubmit, onClose }) {
  const [value, setValue] = useState(
    weightToInput(registration.declared_weight_kg),
  )
  const [error, setError] = useState(null)
  const [alert, setAlert] = useState(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const read = readWeight(value)
    if (read.error) {
      setError(read.error)
      return
    }
    setPending(true)
    try {
      await onSubmit(read.value)
      onClose()
    } catch (failure) {
      if (failure.fieldErrors?.declared_weight_kg)
        setError(failure.fieldErrors.declared_weight_kg)
      else if (failure.response?.status !== 429)
        setAlert(errorMessage(failure, 'Enregistrement impossible. Réessayez.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-label="Poids déclaré"
      className="flex flex-col gap-5 pb-4"
    >
      <FormAlert>{alert}</FormAlert>
      <FormField
        label="Poids déclaré (kg)"
        hint="La catégorie est recalculée avec ce poids."
        error={error}
        required
      >
        <Input
          inputMode="decimal"
          autoComplete="off"
          autoFocus
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setError(null)
          }}
          className="max-w-40"
        />
      </FormField>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" loading={pending}>
          Enregistrer le poids
        </Button>
      </div>
    </form>
  )
}

/**
 * Change the declared weight of a registration. `onSubmit(weight)` returns a
 * promise (its 422 shows under the field, other errors on top).
 */
export function WeightDialog({ registration, onSubmit, onClose }) {
  return (
    <Modal
      open={Boolean(registration)}
      onClose={onClose}
      size="sm"
      title={registration ? `Poids de ${registration.fighter.full_name}` : ''}
      description={
        registration?.category
          ? `Catégorie actuelle : ${registration.category.name}`
          : 'Sans catégorie pour l’instant.'
      }
    >
      {registration && (
        <WeightForm
          key={registration.id}
          registration={registration}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}
