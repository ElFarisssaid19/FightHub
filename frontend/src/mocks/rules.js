/*
 * Business rules of docs/contracts/phase-4.md (sections 4 and 12), for the
 * development mock API only. The app itself never imports this file: it reads
 * `can`, `transitions`, `weight_check`, `available_decisions`... from the API.
 */

export const TIME_ZONE = 'Africa/Casablanca'

export const TOURNAMENT_STATUS_LABELS = {
  draft: 'Brouillon',
  registration_open: 'Inscriptions ouvertes',
  registration_closed: 'Inscriptions clôturées',
  weigh_in: 'Pesée',
  drawn: 'Tirage effectué',
  in_progress: 'En cours',
  completed: 'Terminé',
}

export const REGISTRATION_STATUS_LABELS = {
  registered: 'Inscrit',
  weighed_in: 'Pesé',
  withdrawn: 'Forfait',
  disqualified: 'Disqualifié',
}

export const DISCIPLINE_LABELS = {
  kickboxing: 'Kickboxing',
  k1: 'K-1',
  muay_thai: 'Muay-thaï',
  boxing: 'Boxe anglaise',
  mma: 'MMA',
}

export const SEX_LABELS = { male: 'Masculin', female: 'Féminin' }

export const ACTIVE = new Set(['registered', 'weighed_in'])

/** Statuses before the draw (registrations and categories still move). */
export const BEFORE_DRAW = new Set([
  'registration_open',
  'registration_closed',
  'weigh_in',
])
export const AFTER_DRAW = new Set(['drawn', 'in_progress', 'completed'])
export const CATEGORIES_EDITABLE = new Set([
  'draft',
  'registration_open',
  'registration_closed',
])

/* Weights */

/** Integer hundredths of a kg (Weight::toHundredths). */
export const hundredths = (kg) => Math.round(Number(kg) * 100)

/** "63,5", "64", "62,75" (Weight::format). */
export function formatKg(kg) {
  const value = hundredths(kg) / 100
  return String(value).replace('.', ',')
}

/**
 * A weight from the request: number or string, comma accepted, 2 decimals at
 * most. Returns `{ value }` or `{ error: 'missing' | 'numeric' | 'decimals' }`.
 */
export function parseWeight(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '')
    return { error: 'missing' }
  const text = String(raw).trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(text)) return { error: 'numeric' }
  if ((text.split('.')[1] ?? '').length > 2) return { error: 'decimals' }
  return { value: hundredths(text) / 100 }
}

/* Dates (Casablanca) */

const partsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})
const offsetFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  timeZoneName: 'longOffset',
})

function wallClock(date) {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(date).map(({ type, value }) => [type, value]),
  )
  return parts
}

/** "+01:00" for the Casablanca offset at `date`. */
export function offsetAt(date) {
  const name =
    offsetFormatter
      .formatToParts(date)
      .find((part) => part.type === 'timeZoneName')?.value ?? 'GMT'
  const match = /GMT([+-]\d{2}):?(\d{2})?/.exec(name)
  return match ? `${match[1]}:${match[2] ?? '00'}` : '+00:00'
}

/** ISO 8601 with the Casablanca offset: "2026-12-28T23:59:00+01:00". */
export function toIso(date) {
  const p = wallClock(date)
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${offsetAt(date)}`
}

/** Today in Casablanca, YYYY-MM-DD. */
export function today(now) {
  const p = wallClock(now)
  return `${p.year}-${p.month}-${p.day}`
}

/** YYYY-MM-DD `days` after `isoDate`. */
export function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** "AAAA-MM-JJTHH:MM" read as Casablanca time, as an ISO string. */
export function localToIso(local) {
  const guess = new Date(`${local}:00Z`)
  const offset = offsetAt(guess)
  return `${local}:00${offset}`
}

/** "AAAA-MM-JJTHH:MM" of a stored ISO datetime (already Casablanca time). */
export const isoToLocal = (iso) => (iso ? iso.slice(0, 16) : null)

/** "02/01/2027" */
export function frDate(isoDate) {
  const [year, month, day] = isoDate.slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

/** "28/12/2026 à 23:59" */
export function frDateTime(iso) {
  return `${frDate(iso)} à ${iso.slice(11, 16)}`
}

/** "28/12/2026 23:59" (CSV). */
export function csvDateTime(iso) {
  return `${frDate(iso)} ${iso.slice(11, 16)}`
}

export const isValidDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value

/** Age in full years on `onDate` (both YYYY-MM-DD). */
export function ageOn(birthDate, onDate) {
  const [by, bm, bd] = birthDate.split('-').map(Number)
  const [y, m, d] = onDate.split('-').map(Number)
  let age = y - by
  if (m < bm || (m === bm && d < bd)) age -= 1
  return age
}

export function deadlinePassed(tournament, now) {
  return (
    tournament.registration_deadline !== null &&
    now.getTime() >= Date.parse(tournament.registration_deadline)
  )
}

/* Categories */

export function weightLabel({ weight_min, weight_max }) {
  if (weight_max !== null) return `-${formatKg(weight_max)} kg`
  if (weight_min !== null) return `+${formatKg(weight_min)} kg`
  return 'Toutes catégories'
}

export function categoryLabel(category) {
  const ages =
    category.age_min === category.age_max
      ? `${category.age_min} ans`
      : `${category.age_min}-${category.age_max} ans`
  return [SEX_LABELS[category.sex], ages, weightLabel(category)].join(' · ')
}

export const sortCategories = (categories) =>
  [...categories].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)

/** ]weight_min, weight_max] without tolerance, ages inclusive. */
export function categoryMatches(category, sex, age, weight, tolerance = 0) {
  if (category.sex !== sex) return false
  if (age < category.age_min || age > category.age_max) return false
  const w = hundredths(weight)
  if (category.weight_min !== null && w <= hundredths(category.weight_min))
    return false
  if (
    category.weight_max !== null &&
    w > hundredths(category.weight_max) + hundredths(tolerance)
  )
    return false
  return true
}

/** Section 4.4: same sex, ages and weights overlapping (null = infinite). */
export function categoriesOverlap(a, b) {
  if (a.sex !== b.sex) return false
  if (!(a.age_min <= b.age_max && b.age_min <= a.age_max)) return false
  const min = (c) =>
    c.weight_min === null ? -Infinity : hundredths(c.weight_min)
  const max = (c) =>
    c.weight_max === null ? Infinity : hundredths(c.weight_max)
  return min(a) < max(b) && min(b) < max(a)
}

/** Tournament::findCategoryFor: the first category that matches, or null. */
export function findCategoryFor(categories, tournament, fighter, weight) {
  const age = ageOn(fighter.birth_date, tournament.starts_on)
  return (
    sortCategories(categories).find((category) =>
      categoryMatches(category, fighter.sex, age, weight),
    ) ?? null
  )
}

/** Section 4.7: weight check against the current category (tolerance on top). */
export function weightCheck(registration, category, tolerance) {
  if (registration.weighed_weight_kg === null) return null
  if (!category) return 'no_category'
  const w = hundredths(registration.weighed_weight_kg)
  if (category.weight_min !== null && w <= hundredths(category.weight_min))
    return 'below_minimum'
  if (
    category.weight_max !== null &&
    w > hundredths(category.weight_max) + hundredths(tolerance)
  )
    return 'above_maximum'
  return 'within_limits'
}

export function decisionRequired(registration, check) {
  if (registration.status !== 'weighed_in') return false
  if (check === 'above_maximum' || check === 'no_category') return true
  return check === 'below_minimum' && registration.kept_in_category_at === null
}

/**
 * Section 4.5, recalculation of an existing registration: the category it
 * should have now (id or null).
 */
export function recalculatedCategoryId(registration, tournament, categories) {
  const fighter = registration.fighter
  if (registration.weighed_weight_kg === null) {
    return (
      findCategoryFor(
        categories,
        tournament,
        fighter,
        registration.declared_weight_kg,
      )?.id ?? null
    )
  }
  const current = categories.find((c) => c.id === registration.category_id)
  if (current) {
    const age = ageOn(fighter.birth_date, tournament.starts_on)
    const check = weightCheck(
      registration,
      current,
      tournament.weigh_in_tolerance_kg,
    )
    const stillAccepted =
      current.sex === fighter.sex &&
      age >= current.age_min &&
      age <= current.age_max
    if (
      stillAccepted &&
      (check === 'within_limits' || check === 'below_minimum')
    ) {
      return current.id
    }
  }
  return (
    findCategoryFor(
      categories,
      tournament,
      fighter,
      registration.weighed_weight_kg,
    )?.id ?? null
  )
}

/* Messages (section 12): agreement with the fighter's sex */

const agree = (fighter, masculine, feminine) =>
  fighter.sex === 'female' ? feminine : masculine

/**
 * Section 5.6: decisions offered for a weight check, in the contract's order
 * (`move` only with a proposed category, `disqualify` always).
 */
export function availableDecisions(check, proposed) {
  const move = proposed ? ['move'] : []
  if (check === 'below_minimum') return ['keep', ...move, 'disqualify']
  if (check === 'above_maximum' || check === 'no_category')
    return [...move, 'disqualify']
  return []
}

/** Section 5.6, `message` of a weigh result (decision 14). */
export function weighMessage({
  check,
  weight,
  category,
  tolerance,
  proposed,
  fighter,
}) {
  const kg = `${formatKg(weight)} kg`
  const pronoun = agree(fighter, 'le', 'la')
  if (check === 'no_category') {
    const who = agree(fighter, 'ce combattant', 'cette combattante')
    return proposed
      ? `${kg} : ${who} n’a pas de catégorie. Catégorie proposée : ${proposed.name}.`
      : `${kg} : ${who} n’a pas de catégorie et aucune catégorie ne correspond à ce poids : disqualifiez-${pronoun} ou annulez la pesée.`
  }
  if (check === 'below_minimum') {
    const head = `${kg} : sous la limite de ${category.name} (plus de ${formatKg(category.weight_min)} kg).`
    return proposed
      ? `${head} Vous pouvez ${pronoun} maintenir dans sa catégorie ou ${pronoun} placer en ${proposed.name}.`
      : `${head} Aucune catégorie plus légère ne correspond à ce poids : vous pouvez ${pronoun} maintenir dans sa catégorie ou ${pronoun} disqualifier.`
  }

  let range
  if (category.weight_max !== null) {
    const max = (hundredths(category.weight_max) + hundredths(tolerance)) / 100
    range =
      hundredths(tolerance) > 0
        ? `jusqu’à ${formatKg(max)} kg avec la tolérance de ${formatKg(tolerance)} kg`
        : `jusqu’à ${formatKg(max)} kg`
  } else if (category.weight_min !== null) {
    range = `plus de ${formatKg(category.weight_min)} kg`
  } else {
    range = 'sans limite de poids'
  }
  if (check === 'within_limits')
    return `${kg} : dans les limites de ${category.name} (${range}).`
  return proposed
    ? `${kg} : hors limites pour ${category.name} (${range}). Catégorie proposée : ${proposed.name}.`
    : `${kg} : hors limites pour ${category.name} (${range}). Aucune catégorie ne correspond à ce poids : disqualifiez ${agree(fighter, 'le combattant', 'la combattante')} ou annulez la pesée.`
}

export const messages = {
  notFound: 'Non trouvé',
  unauthenticated: 'Non authentifié.',
  adminOnly: 'Cette action est réservée au super administrateur.',
  coachOnly: "Vous n'avez pas accès à cette action.",
  deleteDraftOnly: 'Seul un tournoi en brouillon peut être supprimé.',
  scheduleLocked:
    'Les dates, la discipline, la date limite et la tolérance ne sont plus modifiables : la pesée a commencé.',
  transitionNotAllowed: (from, to) =>
    `Impossible de passer de « ${TOURNAMENT_STATUS_LABELS[from]} » à « ${TOURNAMENT_STATUS_LABELS[to]} ».`,
  alreadyInStatus: (status) =>
    `Le tournoi est déjà au statut « ${TOURNAMENT_STATUS_LABELS[status]} ».`,
  openWithoutCategory:
    'Ajoutez au moins une catégorie avant d’ouvrir les inscriptions.',
  openWithPastDeadline: (deadline) =>
    `La date limite d’inscription (${frDateTime(deadline)}) est passée : modifiez-la avant d’ouvrir les inscriptions.`,
  backWithWeighed: (count) =>
    count > 1
      ? `Impossible de revenir aux inscriptions clôturées : ${count} combattants ont déjà été pesés. Annulez leurs pesées d’abord.`
      : 'Impossible de revenir aux inscriptions clôturées : 1 combattant a déjà été pesé. Annulez leurs pesées d’abord.',
  categoriesLocked:
    'Les catégories ne sont plus modifiables : la pesée a commencé.',
  categoryHasActive: (count) =>
    count > 1
      ? `Impossible de supprimer cette catégorie : ${count} combattants actifs y sont inscrits.`
      : 'Impossible de supprimer cette catégorie : 1 combattant actif y est inscrit.',
  coachClosed: 'Les inscriptions à ce tournoi sont fermées.',
  coachDeadline: (deadline) =>
    `La date limite d’inscription (${frDateTime(deadline)}) est dépassée.`,
  adminDraft: 'Ouvrez les inscriptions avant d’inscrire des combattants.',
  adminAfterDraw:
    'Les inscriptions ne sont plus modifiables après le tirage au sort.',
  onlyRegisteredEditable:
    'Seule une inscription au statut « Inscrit » peut être modifiée.',
  removalNotAllowed:
    'Les inscriptions ne peuvent pas être retirées dans ce statut du tournoi.',
  alreadyWithdrawn: (f) => `${f.full_name} est déjà forfait.`,
  disqualifiedCannotBeRemoved: (f) =>
    `${f.full_name} est ${agree(f, 'disqualifié', 'disqualifiée')} : son inscription ne peut plus être retirée.`,
  disqualifyNotAllowed:
    'La disqualification n’est pas possible dans ce statut du tournoi.',
  alreadyDisqualified: (f) =>
    `${f.full_name} est déjà ${agree(f, 'disqualifié', 'disqualifiée')}.`,
  withdrawnCannotBeDisqualified: (f) =>
    `${f.full_name} est forfait : ${agree(f, 'il', 'elle')} ne peut pas être ${agree(f, 'disqualifié', 'disqualifiée')}.`,
  reinstateAfterDraw:
    'Les inscriptions ne peuvent plus être réintégrées après le tirage au sort.',
  notWithdrawnNorDisqualified: (f) =>
    `${f.full_name} n’est ni forfait ni ${agree(f, 'disqualifié', 'disqualifiée')}.`,
  weighInClosed: 'La pesée n’est pas ouverte pour ce tournoi.',
  cannotWeigh: (f, status) =>
    `Impossible de peser ${f.full_name} : ${agree(f, 'il', 'elle')} est ${status === 'withdrawn' ? 'forfait' : agree(f, 'disqualifié', 'disqualifiée')}.`,
  weighBeforeKeep: (f) =>
    `Pesez ${f.full_name} avant de décider de sa catégorie.`,
  cannotKeep: (f, status) =>
    `Impossible de maintenir ${f.full_name} : ${agree(f, 'il', 'elle')} est ${status === 'withdrawn' ? 'forfait' : agree(f, 'disqualifié', 'disqualifiée')}.`,
  keepOnlyBelowMinimum:
    'Seul un combattant pesé sous la limite basse de sa catégorie peut y être maintenu.',
  alreadyKept: (f) =>
    `${f.full_name} est déjà ${agree(f, 'maintenu', 'maintenue')} dans sa catégorie.`,
  weighBeforeMove: (f) => `Pesez ${f.full_name} avant de changer sa catégorie.`,
  cannotMove: (f, status) =>
    `Impossible de changer la catégorie de ${f.full_name} : ${agree(f, 'il', 'elle')} est ${status === 'withdrawn' ? 'forfait' : agree(f, 'disqualifié', 'disqualifiée')}.`,
  absentAlreadyWeighed: (f) =>
    `${f.full_name} a déjà été ${agree(f, 'pesé', 'pesée')} : annulez la pesée avant de ${agree(f, 'le', 'la')} déclarer ${agree(f, 'absent', 'absente')}.`,
  absentDisqualified: (f) =>
    `${f.full_name} est ${agree(f, 'disqualifié', 'disqualifiée')}.`,
  notWeighedYet: (f) =>
    `${f.full_name} n’a pas encore été ${agree(f, 'pesé', 'pesée')}.`,
  cannotUndo: (f, status) =>
    `Impossible d’annuler la pesée de ${f.full_name} : ${agree(f, 'il', 'elle')} est ${status === 'withdrawn' ? 'forfait' : agree(f, 'disqualifié', 'disqualifiée')}. Réintégrez-${agree(f, 'le', 'la')} d’abord.`,

  /* Refusal reasons (5.4) */
  fighterNotFound: 'Combattant introuvable.',
  archived: (f) =>
    `${f.full_name} est ${agree(f, 'archivé', 'archivée')} : restaurez sa fiche avant de l’inscrire.`,
  alreadyRegistered: (f, status) => {
    const suffix = {
      withdrawn: ' (forfait)',
      disqualified: ` (${agree(f, 'disqualifié', 'disqualifiée')})`,
    }[status]
    return `${f.full_name} est déjà ${agree(f, 'inscrit', 'inscrite')} à ce tournoi${suffix ?? ''}.`
  },
  noCategory: (f, tournament, weight) =>
    `Aucune catégorie ne correspond à ${f.full_name} : ${SEX_LABELS[f.sex]}, ${ageOn(f.birth_date, tournament.starts_on)} ans le ${frDate(tournament.starts_on)}, ${formatKg(weight)} kg.`,

  /* 422 business messages */
  overlap: (c) =>
    `Cette catégorie chevauche « ${c.name} » (${categoryLabel(c)}).`,
  categoryNameTaken: 'Une catégorie porte déjà ce nom dans ce tournoi.',
  categoryNotInTournament: 'Cette catégorie n’appartient pas à ce tournoi.',
  categoryRefuses: (c, f, tournament, weight) =>
    `La catégorie « ${c.name} » n’accepte pas ce combattant (${SEX_LABELS[f.sex]}, ${ageOn(f.birth_date, tournament.starts_on)} ans le ${frDate(tournament.starts_on)}, ${formatKg(weight)} kg).`,
  alreadyInCategory: (f) => `${f.full_name} est déjà dans cette catégorie.`,
  duplicateFighter: 'Ce combattant apparaît deux fois dans la liste.',
  orderIds:
    'La liste doit contenir toutes les catégories du tournoi, une seule fois chacune.',
  weightRange: 'Le poids doit être compris entre 20 et 150 kg.',
  weightDecimals:
    'Le poids accepte deux décimales au maximum (exemple : 62,5).',
}
