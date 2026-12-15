import { ageFromBirthDate } from '../../../lib/format'

export const MIN_AGE = 6
export const MAX_AGE = 60
export const MIN_WEIGHT = 20
export const MAX_WEIGHT = 150
export const MIN_HEIGHT = 100
export const MAX_HEIGHT = 230

/* Letters (accents included), spaces, hyphens, apostrophes; a letter at both ends. */
const NAME = /^\p{L}[\p{L}\p{M} '’-]*\p{L}$/u
const WEIGHT = /^\d{1,3}([.,]\d{1,2})?$/

export const EMPTY_FIGHTER = {
  club_id: '',
  first_name: '',
  last_name: '',
  birth_date: '',
  sex: '',
  weight_kg: '',
  height_cm: '',
  level: '',
  license_number: '',
  wins: '0',
  losses: '0',
  draws: '0',
  notes: '',
}

/** Form values from an API fighter. */
export function fighterToValues(fighter) {
  return {
    club_id: String(fighter.club?.id ?? ''),
    first_name: fighter.first_name,
    last_name: fighter.last_name,
    birth_date: fighter.birth_date,
    sex: fighter.sex,
    weight_kg: String(fighter.weight_kg).replace('.', ','),
    height_cm: fighter.height_cm ? String(fighter.height_cm) : '',
    level: fighter.level,
    license_number: fighter.license_number ?? '',
    wins: String(fighter.record.wins),
    losses: String(fighter.record.losses),
    draws: String(fighter.record.draws),
    notes: fighter.notes ?? '',
  }
}

/** API payload from the form values (club_id only for the super admin). */
export function valuesToPayload(values, { withClub }) {
  const text = (value) => (value.trim() === '' ? null : value.trim())
  return {
    ...(withClub ? { club_id: Number(values.club_id) } : {}),
    first_name: values.first_name.trim().replace(/\s+/g, ' '),
    last_name: values.last_name.trim().replace(/\s+/g, ' '),
    birth_date: values.birth_date,
    sex: values.sex,
    weight_kg: values.weight_kg.trim().replace(',', '.'),
    height_cm: values.height_cm === '' ? null : Number(values.height_cm),
    level: values.level,
    license_number: text(values.license_number),
    wins: Number(values.wins || 0),
    losses: Number(values.losses || 0),
    draws: Number(values.draws || 0),
    notes: text(values.notes),
  }
}

function nameError(value, label) {
  const name = value.trim().replace(/\s+/g, ' ')
  if (name === '') return `Saisissez le ${label}.`
  if (name.length < 2) return `Le ${label} doit faire au moins 2 lettres.`
  if (!NAME.test(name))
    return `Le ${label} ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.`
  return null
}

function recordError(value) {
  if (value === '') return null
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 && number <= 999
    ? null
    : 'Entre 0 et 999.'
}

/** Client checks, the same limits as the API. */
export function validateFighter(values, { withClub }) {
  const errors = {}
  if (withClub && !values.club_id)
    errors.club_id = 'Choisissez le club du combattant.'

  errors.first_name = nameError(values.first_name, 'prénom')
  errors.last_name = nameError(values.last_name, 'nom')

  const age = ageFromBirthDate(values.birth_date)
  if (!values.birth_date) errors.birth_date = 'Saisissez la date de naissance.'
  else if (age === null)
    errors.birth_date = 'Saisissez une date de naissance valide.'
  else if (age < MIN_AGE || age > MAX_AGE)
    errors.birth_date = `L’âge doit être compris entre ${MIN_AGE} et ${MAX_AGE} ans.`

  if (!values.sex) errors.sex = 'Choisissez le sexe.'
  if (!values.level) errors.level = 'Choisissez le niveau.'

  const weight = values.weight_kg.trim()
  if (weight === '') errors.weight_kg = 'Saisissez le poids.'
  else if (!WEIGHT.test(weight))
    errors.weight_kg =
      'Saisissez un poids en kg, deux décimales au maximum (exemple : 62,5).'
  else {
    const kg = Number(weight.replace(',', '.'))
    if (kg < MIN_WEIGHT || kg > MAX_WEIGHT)
      errors.weight_kg = `Le poids doit être compris entre ${MIN_WEIGHT} et ${MAX_WEIGHT} kg.`
  }

  if (values.height_cm !== '') {
    const height = Number(values.height_cm)
    if (!Number.isInteger(height) || height < MIN_HEIGHT || height > MAX_HEIGHT)
      errors.height_cm = `La taille doit être comprise entre ${MIN_HEIGHT} et ${MAX_HEIGHT} cm.`
  }

  for (const key of ['wins', 'losses', 'draws'])
    errors[key] = recordError(values[key])

  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => Boolean(message)),
  )
}

/**
 * "Open de Marrakech : Seniors Masculin -63,5 kg → sans catégorie." for the
 * `category_changes` of a fighter update.
 */
export function categoryChangesText(changes) {
  return changes
    .map(
      (change) =>
        `${change.tournament.name} : ${change.from?.name ?? 'sans catégorie'} → ${change.to?.name ?? 'sans catégorie'}.`,
    )
    .join(' ')
}
