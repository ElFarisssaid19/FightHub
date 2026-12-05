import { FIGHTER_LEVEL, SEX } from '../../../lib/domain'
import { formatNumber } from '../../../lib/format'

/** Filters kept in the URL (same names as the API parameters). */
export const FILTER_KEYS = [
  'sex',
  'level',
  'age_min',
  'age_max',
  'weight_min',
  'weight_max',
  'club_id',
]

export const SORT_OPTIONS = [
  { value: 'name', label: 'Nom (A à Z)' },
  { value: 'age', label: 'Âge (plus jeunes)' },
  { value: 'weight', label: 'Poids (plus légers)' },
  { value: 'record', label: 'Palmarès' },
  { value: 'newest', label: 'Ajoutés récemment' },
]

/** Values of the sheet filters read from the URL. */
export function readFilters(searchParams) {
  return Object.fromEntries(
    FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']),
  )
}

/** Number of sheet filters in use (the club filter only counts for admins). */
export function activeFilterCount(filters) {
  return FILTER_KEYS.filter((key) => filters[key] !== '').length
}

const kg = (value) => `${formatNumber(Number(value.replace(',', '.')), 1)} kg`

/**
 * Removable chips for the filters in use: `{ keys, label }` (removing a range
 * chip clears both bounds).
 */
export function filterChips(filters, clubName) {
  const chips = []
  if (filters.sex) {
    chips.push({ keys: ['sex'], label: SEX[filters.sex]?.label ?? filters.sex })
  }
  if (filters.level) {
    chips.push({
      keys: ['level'],
      label: FIGHTER_LEVEL[filters.level] ?? filters.level,
    })
  }
  if (filters.age_min || filters.age_max) {
    let label = `${filters.age_min} à ${filters.age_max} ans`
    if (!filters.age_max) label = `${filters.age_min} ans et plus`
    if (!filters.age_min) label = `${filters.age_max} ans et moins`
    chips.push({ keys: ['age_min', 'age_max'], label })
  }
  if (filters.weight_min || filters.weight_max) {
    let label = `${kg(filters.weight_min)} à ${kg(filters.weight_max)}`
    if (!filters.weight_max) label = `${kg(filters.weight_min)} et plus`
    if (!filters.weight_min) label = `${kg(filters.weight_max)} et moins`
    chips.push({ keys: ['weight_min', 'weight_max'], label })
  }
  if (filters.club_id) {
    chips.push({ keys: ['club_id'], label: clubName ?? 'Club choisi' })
  }
  return chips
}
