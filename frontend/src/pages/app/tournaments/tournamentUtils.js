import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../../../components/ui/useToast'
import { errorMessage } from '../../../lib/api'
import { plural } from '../../../lib/format'

/** Current time, refreshed every `interval` ms (countdowns). */
export function useNow(interval = 30_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(timer)
  }, [interval])
  return now
}

/**
 * Toast for a failed action: the API message as it is sent (409 business
 * refusals included). 429 is already announced by the API bridge.
 */
export function useErrorToast() {
  const { toast } = useToast()
  return useCallback(
    (error, title = 'Action impossible') => {
      const status = error?.response?.status
      if (status === 429) return
      toast({
        title,
        description: errorMessage(error, 'Réessayez dans un instant.'),
        tone: status === 409 ? 'warning' : 'danger',
        duration: 8000,
      })
    },
    [toast],
  )
}

/**
 * Categories grouped by sex and age range, in sort_order of each group's
 * first category. The age group label comes from the presets when a preset
 * group has the same ages ("Seniors").
 */
export function groupCategories(categories, presets = []) {
  const groupLabel = (category) =>
    presets
      .flatMap((preset) => preset.age_groups)
      .find(
        (group) =>
          group.age_min === category.age_min &&
          group.age_max === category.age_max,
      )?.label
  const groups = new Map()
  for (const category of [...categories].sort(
    (a, b) => a.sort_order - b.sort_order,
  )) {
    const key = `${category.sex}-${category.age_min}-${category.age_max}`
    if (!groups.has(key)) {
      const ages =
        category.age_min === category.age_max
          ? `${category.age_min} ans`
          : `${category.age_min} à ${category.age_max} ans`
      groups.set(key, {
        key,
        sex: category.sex,
        title: [groupLabel(category), category.sex_label]
          .filter(Boolean)
          .join(' '),
        ages,
        items: [],
      })
    }
    groups.get(key).items.push(category)
  }
  return [...groups.values()]
}

const WEIGHT = /^\d{1,3}([.,]\d{1,2})?$/

/**
 * Form check of a weight field (same limits as the API): `{ value }` with a
 * dot decimal for the request, or `{ error }`.
 */
export function readWeight(input, { min = 20, max = 150 } = {}) {
  const text = String(input ?? '').trim()
  if (text === '') return { error: 'Saisissez le poids.' }
  if (!WEIGHT.test(text))
    return { error: 'Poids en kg, deux décimales au maximum (exemple : 62,5).' }
  const value = Number(text.replace(',', '.'))
  if (value < min || value > max)
    return { error: `Le poids doit être compris entre ${min} et ${max} kg.` }
  return { value: text.replace(',', '.') }
}

/** What reinstating did: new status, and a warning when the category moved. */
export function reinstatementToast(body) {
  const { data, reinstatement } = body
  const name = data.fighter.full_name
  const lines = [
    `${name} : ${reinstatement.previous_status_label} → ${data.status_label}.`,
  ]
  let tone = 'success'
  if (!data.category) {
    lines.push(
      'Aucune catégorie ne correspond : l’inscription reste active, sans catégorie.',
    )
    tone = 'warning'
  } else if (reinstatement.category_changed) {
    lines.push(
      `Catégorie : ${reinstatement.previous_category?.name ?? 'sans catégorie'} → ${data.category.name}.`,
    )
    tone = 'warning'
  }
  if (data.decision_required) {
    lines.push('Son poids de pesée demande une décision (onglet Pesée).')
    tone = 'warning'
  }
  return { title: 'Inscription réintégrée', description: lines.join(' '), tone }
}

/** "2 combattants ont changé de catégorie, 1 n’a plus de catégorie." */
export function reassignmentSummary(report) {
  const parts = []
  if (report.moved > 0)
    parts.push(
      `${plural(report.moved, 'combattant')} ${report.moved > 1 ? 'ont' : 'a'} changé de catégorie`,
    )
  if (report.unassigned > 0)
    parts.push(
      `${plural(report.unassigned, 'combattant')} ${report.unassigned > 1 ? 'n’ont' : 'n’a'} plus de catégorie`,
    )
  if (parts.length === 0) return 'Aucune inscription n’a changé de catégorie.'
  return `${parts.join(', ')}.`
}
