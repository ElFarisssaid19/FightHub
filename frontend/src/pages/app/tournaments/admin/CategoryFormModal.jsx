import { useState } from 'react'
import { Button } from '../../../../components/ui/Button'
import { FormField } from '../../../../components/ui/FormField'
import { Input } from '../../../../components/ui/Input'
import { Modal } from '../../../../components/ui/Modal'
import { SegmentedControl } from '../../../../components/ui/SegmentedControl'
import {
  useCreateCategory,
  useUpdateCategory,
} from '../../../../features/tournaments/useTournaments'
import { useFormState } from '../../../../hooks/useFormState'
import { errorMessage } from '../../../../lib/api'
import { SEX } from '../../../../lib/domain'
import { weightToInput } from '../../../../lib/format'
import { FormAlert } from '../../../auth/AuthCard'

const SEX_OPTIONS = Object.entries(SEX).map(([value, { label }]) => ({
  value,
  label,
}))

const toValues = (category) => ({
  name: category?.name ?? '',
  sex: category?.sex ?? 'male',
  age_min: category ? String(category.age_min) : '',
  age_max: category ? String(category.age_max) : '',
  weight_min: weightToInput(category?.weight_min),
  weight_max: weightToInput(category?.weight_max),
})

const toPayload = (values) => ({
  name: values.name.trim(),
  sex: values.sex,
  age_min: values.age_min.trim(),
  age_max: values.age_max.trim(),
  weight_min: values.weight_min.trim() || null,
  weight_max: values.weight_max.trim() || null,
})

function CategoryForm({ tournament, category, onClose, onSaved }) {
  const create = useCreateCategory()
  const update = useUpdateCategory()
  const [alert, setAlert] = useState(null)
  const { values, setValue, errors, setErrors, field } = useFormState(
    toValues(category),
  )

  async function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const found = {}
    if (values.name.trim().length < 2)
      found.name = 'Donnez un nom à la catégorie.'
    if (values.age_min.trim() === '') found.age_min = 'Saisissez l’âge minimum.'
    if (values.age_max.trim() === '') found.age_max = 'Saisissez l’âge maximum.'
    setErrors(found)
    if (Object.keys(found).length) return

    try {
      const input = { tournamentId: tournament.id, payload: toPayload(values) }
      const result = category
        ? await update.mutateAsync({ ...input, id: category.id })
        : await create.mutateAsync(input)
      onSaved(result)
    } catch (error) {
      if (error.fieldErrors) {
        const { overlap, ...fields } = error.fieldErrors
        setErrors(fields)
        // An overlap concerns the whole category: shown on top, not under a field.
        setAlert(overlap ?? 'Vérifiez les champs signalés.')
      } else if (error.response?.status !== 429) {
        setAlert(errorMessage(error, 'Enregistrement impossible. Réessayez.'))
      }
    }
  }

  return (
    <form
      noValidate
      aria-label={category ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 pb-4"
    >
      <FormAlert>{alert}</FormAlert>
      <FormField
        label="Nom"
        hint="Exemple : Seniors Masculin -63,5 kg"
        error={errors.name}
        required
      >
        <Input autoComplete="off" {...field('name')} />
      </FormField>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 px-1 text-sm font-medium text-chalk">
          Sexe
        </legend>
        <SegmentedControl
          label="Sexe"
          options={SEX_OPTIONS}
          value={values.sex}
          onChange={(sex) => setValue('sex', sex)}
          className="self-start"
        />
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Âge minimum" error={errors.age_min} required>
          <Input
            type="number"
            inputMode="numeric"
            min={6}
            max={99}
            {...field('age_min')}
          />
        </FormField>
        <FormField label="Âge maximum" error={errors.age_max} required>
          <Input
            type="number"
            inputMode="numeric"
            min={6}
            max={99}
            {...field('age_max')}
          />
        </FormField>
        <FormField
          label="Plus de (kg)"
          hint="Limite basse exclue. Vide : pas de limite."
          error={errors.weight_min}
        >
          <Input
            inputMode="decimal"
            placeholder="60"
            {...field('weight_min')}
          />
        </FormField>
        <FormField
          label="Jusqu’à (kg)"
          hint="Limite haute comprise. Vide : catégorie ouverte."
          error={errors.weight_max}
        >
          <Input
            inputMode="decimal"
            placeholder="63,5"
            {...field('weight_max')}
          />
        </FormField>
      </div>
      <p className="text-xs text-chalk-muted">
        L’âge compte le premier jour du tournoi. Deux catégories du même sexe ne
        peuvent pas se chevaucher en âge et en poids.
      </p>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" loading={create.isPending || update.isPending}>
          {category ? 'Enregistrer' : 'Ajouter la catégorie'}
        </Button>
      </div>
    </form>
  )
}

/**
 * Add or edit a category. `onSaved` gets the API body
 * (`{ data, reassignment }`).
 */
export function CategoryFormModal({
  open,
  onClose,
  tournament,
  category,
  onSaved,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={category ? `Modifier ${category.name}` : 'Nouvelle catégorie'}
      description="Sexe, tranche d’âge et tranche de poids."
    >
      <CategoryForm
        key={category?.id ?? 'new'}
        tournament={tournament}
        category={category}
        onClose={onClose}
        onSaved={onSaved}
      />
    </Modal>
  )
}
