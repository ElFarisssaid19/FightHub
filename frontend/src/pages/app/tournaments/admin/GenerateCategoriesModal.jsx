import { CircleCheck, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../../components/ui/Button'
import { Checkbox } from '../../../../components/ui/Checkbox'
import { FormField } from '../../../../components/ui/FormField'
import { Modal } from '../../../../components/ui/Modal'
import { Select } from '../../../../components/ui/Select'
import { Spinner } from '../../../../components/ui/Spinner'
import { useGenerateCategories } from '../../../../features/tournaments/useTournaments'
import { errorMessage } from '../../../../lib/api'
import { plural } from '../../../../lib/format'
import { FormAlert } from '../../../auth/AuthCard'
import { reassignmentSummary } from '../tournamentUtils'

function toggle(list, value) {
  return list.includes(value)
    ? list.filter((entry) => entry !== value)
    : [...list, value]
}

function GenerateForm({ tournament, presets, onDone, onClose }) {
  const generate = useGenerateCategories()
  const [presetKey, setPresetKey] = useState(
    (presets.find((p) => p.default) ?? presets[0])?.key ?? '',
  )
  const [groups, setGroups] = useState([])
  const [sexes, setSexes] = useState(['male', 'female'])
  const [errors, setErrors] = useState({})
  const [alert, setAlert] = useState(null)
  const preset = presets.find((p) => p.key === presetKey)

  const planned = (preset?.age_groups ?? [])
    .filter((group) => groups.includes(group.key))
    .reduce(
      (sum, group) =>
        sum + sexes.reduce((total, sex) => total + group.categories[sex], 0),
      0,
    )

  async function handleSubmit(event) {
    event.preventDefault()
    setAlert(null)
    const found = {}
    if (groups.length === 0)
      found.age_groups = 'Choisissez au moins un groupe d’âge.'
    if (sexes.length === 0) found.sexes = 'Choisissez au moins un sexe.'
    setErrors(found)
    if (Object.keys(found).length) return
    try {
      const result = await generate.mutateAsync({
        tournamentId: tournament.id,
        payload: { preset: presetKey, age_groups: groups, sexes },
      })
      onDone(result)
    } catch (error) {
      if (error.fieldErrors) {
        setErrors(error.fieldErrors)
        setAlert(Object.values(error.fieldErrors)[0])
      } else if (error.response?.status !== 429) {
        setAlert(errorMessage(error, 'Génération impossible. Réessayez.'))
      }
    }
  }

  return (
    <form
      noValidate
      aria-label="Générer des catégories"
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 pb-4"
    >
      <FormAlert>{alert}</FormAlert>
      {presets.length > 1 ? (
        <FormField label="Modèle" error={errors.preset}>
          <Select
            value={presetKey}
            onChange={(event) => setPresetKey(event.target.value)}
            options={presets.map((p) => ({ value: p.key, label: p.label }))}
          />
        </FormField>
      ) : (
        <p className="text-sm text-chalk-muted">
          Modèle : <span className="text-chalk">{preset?.label}</span>
        </p>
      )}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium text-chalk">
          Groupes d’âge
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {preset?.age_groups.map((group) => (
            <Checkbox
              key={group.key}
              label={`${group.label}, ${group.age_min} à ${group.age_max} ans`}
              description={`Catégories : ${group.categories.male} masculines, ${group.categories.female} féminines`}
              checked={groups.includes(group.key)}
              onChange={() => setGroups((list) => toggle(list, group.key))}
            />
          ))}
        </div>
        {errors.age_groups && (
          <p className="text-xs font-medium text-danger-text">
            {errors.age_groups}
          </p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium text-chalk">Sexes</legend>
        <div className="flex gap-6">
          {[
            ['male', 'Masculin'],
            ['female', 'Féminin'],
          ].map(([value, label]) => (
            <Checkbox
              key={value}
              label={label}
              checked={sexes.includes(value)}
              onChange={() => setSexes((list) => toggle(list, value))}
            />
          ))}
        </div>
        {errors.sexes && (
          <p className="text-xs font-medium text-danger-text">{errors.sexes}</p>
        )}
      </fieldset>

      <p className="text-sm text-chalk-muted" aria-live="polite">
        {planned > 0
          ? `${plural(planned, 'catégorie')} au plus. Celles qui chevauchent une catégorie existante sont ignorées.`
          : 'Cochez les groupes d’âge à créer.'}
      </p>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" loading={generate.isPending}>
          Générer
        </Button>
      </div>
    </form>
  )
}

function GenerateResult({ result, onShowReport, onClose }) {
  const { created, skipped, summary } = result.data
  return (
    <div className="flex flex-col gap-4 pb-4">
      <p className="flex items-start gap-2.5 text-sm text-chalk" role="status">
        <CircleCheck
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-success"
        />
        {summary.created > 0
          ? `${plural(summary.created, 'catégorie')} ${summary.created > 1 ? 'créées' : 'créée'}`
          : 'Aucune catégorie créée'}
        {summary.skipped > 0 &&
          `, ${plural(summary.skipped, 'ignorée')} car elles chevauchent une catégorie existante`}
        .
      </p>
      {created.length > 0 && (
        <p className="text-sm text-chalk-muted">
          Ajoutées à la fin de la liste : de {created[0].name} à{' '}
          {created[created.length - 1].name}.
        </p>
      )}
      {skipped.length > 0 && (
        <ul
          aria-label="Catégories ignorées"
          className="glass-inset flex max-h-56 flex-col divide-y divide-hairline overflow-y-auto"
        >
          {skipped.map((row) => (
            <li
              key={row.name}
              className="flex items-start gap-2 px-4 py-2.5 text-sm"
            >
              <TriangleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-warning"
              />
              <span>
                <span className="text-chalk">{row.name}</span>{' '}
                <span className="text-chalk-muted">{row.reason}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-chalk-muted">
        {reassignmentSummary(result.reassignment)}
      </p>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {result.reassignment.changes.length > 0 && (
          <Button variant="secondary" onClick={onShowReport}>
            Voir la réaffectation
          </Button>
        )}
        <Button onClick={onClose}>Terminer</Button>
      </div>
    </div>
  )
}

/** Categories from a preset: age groups and sexes, then what was created or skipped. */
export function GenerateCategoriesModal({
  open,
  onClose,
  tournament,
  presets,
  onShowReport,
}) {
  const [result, setResult] = useState(null)
  const close = () => {
    setResult(null)
    onClose()
  }
  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      title="Générer depuis les modèles"
      description="Les catégories d’âge et de poids du modèle, pour les groupes choisis."
    >
      {!presets ? (
        <div className="flex justify-center py-8">
          <Spinner label="Chargement des modèles…" />
        </div>
      ) : result ? (
        <GenerateResult
          result={result}
          onClose={close}
          onShowReport={() => {
            onShowReport(result.reassignment)
            close()
          }}
        />
      ) : (
        <GenerateForm
          tournament={tournament}
          presets={presets}
          onDone={setResult}
          onClose={close}
        />
      )}
    </Modal>
  )
}
