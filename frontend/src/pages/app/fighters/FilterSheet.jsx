import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { SegmentedControl } from '../../../components/ui/SegmentedControl'
import { Select } from '../../../components/ui/Select'
import { FIGHTER_LEVEL, SEX } from '../../../lib/domain'
import { FILTER_KEYS } from './fighterFilters'

const SEX_OPTIONS = [
  { value: '', label: 'Tous' },
  ...Object.entries(SEX).map(([value, { label }]) => ({ value, label })),
]

const LEVEL_OPTIONS = [
  { value: '', label: 'Tous' },
  ...Object.entries(FIGHTER_LEVEL).map(([value, label]) => ({ value, label })),
]

const EMPTY = Object.fromEntries(FILTER_KEYS.map((key) => [key, '']))

const toNumber = (value) =>
  value === '' ? null : Number(String(value).replace(',', '.'))

function validate(values) {
  const errors = {}
  const ageMin = toNumber(values.age_min)
  const ageMax = toNumber(values.age_max)
  const weightMin = toNumber(values.weight_min)
  const weightMax = toNumber(values.weight_max)

  for (const [key, value] of Object.entries({
    age_min: ageMin,
    age_max: ageMax,
    weight_min: weightMin,
    weight_max: weightMax,
  })) {
    if (value !== null && (Number.isNaN(value) || value < 0)) {
      errors[key] = 'Saisissez un nombre positif.'
    }
  }
  if (!errors.age_max && ageMin !== null && ageMax !== null && ageMax < ageMin)
    errors.age_max = 'L’âge maximum doit être supérieur à l’âge minimum.'
  if (
    !errors.weight_max &&
    weightMin !== null &&
    weightMax !== null &&
    weightMax < weightMin
  )
    errors.weight_max = 'Le poids maximum doit être supérieur au poids minimum.'
  return errors
}

function SheetForm({ initial, clubs, onApply, onCancel }) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})

  const set = (key) => (value) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }
  const input = (key) => ({
    value: values[key],
    onChange: (event) => set(key)(event.target.value),
  })

  function handleSubmit(event) {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    onApply(values)
  }

  return (
    <form
      noValidate
      aria-label="Filtres des combattants"
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 pb-4"
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 px-1 text-sm font-medium text-chalk">
          Sexe
        </legend>
        <SegmentedControl
          label="Sexe"
          options={SEX_OPTIONS}
          value={values.sex}
          onChange={set('sex')}
          className="self-start"
        />
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 px-1 text-sm font-medium text-chalk">
          Niveau
        </legend>
        <SegmentedControl
          label="Niveau"
          options={LEVEL_OPTIONS}
          value={values.level}
          onChange={set('level')}
          className="self-start"
        />
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Âge minimum" error={errors.age_min}>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="6"
            {...input('age_min')}
          />
        </FormField>
        <FormField label="Âge maximum" error={errors.age_max}>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="60"
            {...input('age_max')}
          />
        </FormField>
        <FormField label="Poids minimum (kg)" error={errors.weight_min}>
          <Input
            inputMode="decimal"
            placeholder="20"
            {...input('weight_min')}
          />
        </FormField>
        <FormField label="Poids maximum (kg)" error={errors.weight_max}>
          <Input
            inputMode="decimal"
            placeholder="150"
            {...input('weight_max')}
          />
        </FormField>
      </div>

      {clubs && (
        <FormField label="Club">
          <Select
            options={[
              { value: '', label: 'Tous les clubs' },
              ...clubs.map((club) => ({
                value: String(club.id),
                label: `${club.name} (${club.city})`,
              })),
            ]}
            {...input('club_id')}
          />
        </FormField>
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
        <Button variant="ghost" onClick={() => onApply(EMPTY)}>
          Effacer les filtres
        </Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="secondary" onClick={onCancel}>
            Annuler
          </Button>
          <Button type="submit">Afficher les résultats</Button>
        </div>
      </div>
    </form>
  )
}

/**
 * Filters of the fighter list in a dialog: sex, level, age and weight ranges,
 * and the club for the super admin (`clubs` given).
 *
 * @param {{ open: boolean, onClose: () => void, filters: Record<string, string>, clubs?: { id: number, name: string, city: string }[] | null, onApply: (filters: Record<string, string>) => void }} props
 */
export function FilterSheet({ open, onClose, filters, clubs, onApply }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Filtrer les combattants"
      description="Les filtres s’ajoutent à la recherche et à l’onglet choisi."
    >
      <SheetForm
        initial={filters}
        clubs={clubs}
        onCancel={onClose}
        onApply={(values) => {
          onApply(values)
          onClose()
        }}
      />
    </Modal>
  )
}
