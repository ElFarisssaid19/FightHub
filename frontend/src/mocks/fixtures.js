/*
 * In-memory data of the development mock API (and of the Vitest tests),
 * shaped like the examples of docs/contracts/phase-4.md. FICTIONAL people:
 * the clubs match the backend demo seeder, the fighters do not exist in the
 * database (ids from 9001 so they never collide with real fighters).
 *
 * Dates are relative to `now`, so the data stays meaningful whatever the day.
 */
import {
  addDays,
  categoriesOverlap,
  findCategoryFor,
  formatKg,
  localToIso,
  SEX_LABELS,
  sortCategories,
  toIso,
  today,
} from './rules'

/** config/fighthub.php, category_presets (copied from the backend). */
export const PRESETS = [
  {
    key: 'kickboxing_amateur',
    label: 'Kickboxing amateur (valeurs par défaut)',
    default: true,
    open_class: true,
    age_groups: [
      {
        key: 'benjamins',
        label: 'Benjamins',
        age_min: 10,
        age_max: 11,
        weights: {
          male: [28, 32, 37, 42, 47, 52],
          female: [28, 32, 37, 42, 47],
        },
      },
      {
        key: 'minimes',
        label: 'Minimes',
        age_min: 12,
        age_max: 13,
        weights: {
          male: [32, 37, 42, 47, 52, 57, 63],
          female: [32, 37, 42, 47, 52, 57],
        },
      },
      {
        key: 'cadets',
        label: 'Cadets',
        age_min: 14,
        age_max: 15,
        weights: {
          male: [42, 47, 52, 57, 63, 69, 74],
          female: [42, 46, 50, 55, 60, 65],
        },
      },
      {
        key: 'juniors',
        label: 'Juniors',
        age_min: 16,
        age_max: 17,
        weights: {
          male: [51, 54, 57, 60, 63.5, 67, 71, 75, 81, 86, 91],
          female: [48, 52, 56, 60, 65, 70],
        },
      },
      {
        key: 'seniors',
        label: 'Seniors',
        age_min: 18,
        age_max: 40,
        weights: {
          male: [51, 54, 57, 60, 63.5, 67, 71, 75, 81, 86, 91],
          female: [48, 52, 56, 60, 65, 70],
        },
      },
      {
        key: 'veterans',
        label: 'Vétérans',
        age_min: 41,
        age_max: 60,
        weights: { male: [60, 67, 75, 81, 91], female: [56, 65] },
      },
    ],
  },
]

/**
 * CategoryPresets::rows(): rows of a preset for some age groups and sexes,
 * by age group, then sex (male first), then weight, with the open class.
 */
export function presetRows(preset, ageGroups = null, sexes = null) {
  const rows = []
  for (const group of preset.age_groups) {
    if (ageGroups && !ageGroups.includes(group.key)) continue
    for (const sex of ['male', 'female']) {
      if (sexes && !sexes.includes(sex)) continue
      let previous = null
      for (const limit of group.weights[sex] ?? []) {
        rows.push(presetRow(group, sex, previous, limit))
        previous = limit
      }
      if (preset.open_class && previous !== null) {
        rows.push(presetRow(group, sex, previous, null))
      }
    }
  }
  return rows
}

function presetRow(group, sex, min, max) {
  const weight = max !== null ? `-${formatKg(max)} kg` : `+${formatKg(min)} kg`
  return {
    name: `${group.label} ${SEX_LABELS[sex]} ${weight}`,
    sex,
    age_min: group.age_min,
    age_max: group.age_max,
    weight_min: min,
    weight_max: max,
  }
}

/** The demo clubs (backend DemoSeeder, ids in creation order). */
export const CLUBS = [
  { id: 1, name: 'Atlas Fight Club', city: 'Marrakech', logo_url: null },
  { id: 2, name: 'Club Nour Chichaoua', city: 'Chichaoua', logo_url: null },
  { id: 3, name: 'Casa Kick Team', city: 'Casablanca', logo_url: null },
  { id: 4, name: 'Souss Combat Agadir', city: 'Agadir', logo_url: null },
  { id: 5, name: 'Rabat Warriors', city: 'Rabat', logo_url: null },
  { id: 6, name: 'Fès Fighting Academy', city: 'Fès', logo_url: null },
]

export const SUPER_ADMIN_USER = { id: 1, name: 'Super Admin' }

/** The coach who registers each club's fighters (Atlas: the demo coach). */
const CLUB_COACHES = {
  1: { id: 2, name: 'Youssef El Amrani' },
  2: { id: 4, name: 'Rachid Ait Lahcen' },
  3: { id: 5, name: 'Karim Bennis' },
  4: { id: 7, name: 'Hassan Oubella' },
  5: { id: 8, name: 'Nabil Chraibi' },
  6: { id: 10, name: 'Driss Fassi' },
}

/*
 * [first name, last name, sex, age, weight, club id]. Ages are kept away from
 * the age group limits: birth dates sit half a year after the birthday.
 */
const FIGHTERS = [
  ['Anouar', 'Sbai', 'male', 20, 62.5, 1],
  ['Hamza', 'Ouali', 'male', 24, 66.2, 1],
  ['Salma', 'Idrissi', 'female', 22, 55.4, 1],
  ['Omar', 'Tazi', 'male', 27, 70.1, 1],
  ['Ilyas', 'Benjelloun', 'male', 16, 59.3, 1],
  ['Nour', 'Lahlou', 'female', 17, 51.6, 1],
  ['Mehdi', 'Alaoui', 'male', 25, 61.8, 3],
  ['Karim', 'Benali', 'male', 21, 74.4, 3],
  ['Sara', 'Bennani', 'female', 19, 59.2, 3],
  ['Anas', 'Mansouri', 'male', 16, 56.4, 3],
  ['Ayoub', 'Chakir', 'male', 30, 80.3, 5],
  ['Imane', 'Berrada', 'female', 26, 64.1, 5],
  ['Reda', 'Squalli', 'male', 23, 63.2, 5],
  ['Zakaria', 'Naciri', 'male', 17, 66.8, 5],
  ['Hicham', 'Ouazzani', 'male', 28, 85.5, 4],
  ['Khadija', 'Amzil', 'female', 24, 47.6, 4],
  ['Youssef', 'Bakkali', 'male', 19, 53.7, 4],
  ['Adil', 'Fassi', 'male', 33, 90.2, 6],
  ['Ghita', 'Sefrioui', 'female', 21, 69.4, 6],
  ['Soufiane', 'Kettani', 'male', 22, 57.9, 6],
  ['Amine', 'Haddad', 'male', 26, 75.6, 2],
  ['Loubna', 'Ait Said', 'female', 18, 52.4, 2],
  ['Walid', 'Zerouali', 'male', 35, 95.4, 2],
  ['Ilyes', 'Mouline', 'male', 9, 31.4, 1],
]

function buildFighters(now) {
  return FIGHTERS.map(([first, last, sex, age, weight, clubId], index) => {
    const birth = new Date(now)
    birth.setUTCFullYear(birth.getUTCFullYear() - age)
    birth.setUTCDate(birth.getUTCDate() - 182)
    const id = 9001 + index
    return {
      fighter: {
        id,
        first_name: first,
        last_name: last,
        full_name: `${first} ${last}`,
        birth_date: birth.toISOString().slice(0, 10),
        sex,
        sex_label: SEX_LABELS[sex],
        weight_kg: weight,
        license_number: `LIC-${String(id - 8900).padStart(3, '0')}`,
        photo_thumb_url: null,
        archived_at: null,
      },
      club: CLUBS.find((club) => club.id === clubId),
    }
  })
}

/** A fresh, independent copy of the mock database. */
export function createDb(now = new Date()) {
  const day = today(now)
  const stamp = (daysAgo = 0, hours = 10) => {
    const date = new Date(now.getTime() - daysAgo * 86_400_000)
    date.setUTCHours(hours - 1, 12, 0, 0)
    return toIso(date)
  }
  const roster = buildFighters(now)
  const db = {
    now: () => new Date(),
    tournaments: [],
    categories: [],
    registrations: [],
    seq: { tournament: 100, category: 1000, registration: 5000 },
  }

  const tournament = (fields) => {
    const t = {
      slug: fields.name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, ''),
      venue: null,
      ends_on: null,
      registration_deadline: null,
      weigh_in_tolerance_kg: 0,
      description: null,
      created_by: SUPER_ADMIN_USER,
      created_at: stamp(20),
      updated_at: stamp(20),
      ...fields,
    }
    db.tournaments.push(t)
    return t
  }

  const addCategories = (t, ageGroups, sexes = null) => {
    let order = db.categories.filter((c) => c.tournament_id === t.id).length
    for (const row of presetRows(PRESETS[0], ageGroups, sexes)) {
      db.seq.category += 1
      order += 1
      db.categories.push({
        id: db.seq.category,
        tournament_id: t.id,
        ...row,
        sort_order: order,
        created_at: t.created_at,
        updated_at: t.created_at,
      })
    }
  }

  const categoriesOf = (t) =>
    db.categories.filter((c) => c.tournament_id === t.id)

  /** A registration of roster fighter #index, category from the declared weight. */
  const register = (t, index, extra = {}) => {
    const { fighter, club } = roster[index]
    const declared = extra.declared ?? fighter.weight_kg
    const category =
      'category' in extra
        ? extra.category
        : findCategoryFor(categoriesOf(t), t, fighter, declared)
    db.seq.registration += 1
    const registration = {
      id: db.seq.registration,
      tournament_id: t.id,
      fighter: { ...fighter },
      club: { ...club },
      category_id: category?.id ?? null,
      status: 'registered',
      declared_weight_kg: declared,
      weighed_weight_kg: null,
      weighed_at: null,
      kept_in_category_at: null,
      registered_by: CLUB_COACHES[club.id],
      created_at: stamp(10 - (index % 7)),
      updated_at: stamp(10 - (index % 7)),
      ...(extra.fields ?? {}),
    }
    db.registrations.push(registration)
    return registration
  }

  const weighed = (weight, minutesAgo = 30, extra = {}) => ({
    status: 'weighed_in',
    weighed_weight_kg: weight,
    weighed_at: toIso(new Date(now.getTime() - minutesAgo * 60_000)),
    ...extra,
  })
  const byName = (t, name) => categoriesOf(t).find((c) => c.name === name)

  /* 1. Registrations open: the full default preset (90 categories). */
  const open = tournament({
    id: 1,
    name: 'Open de Marrakech de Kickboxing 2027',
    discipline: 'kickboxing',
    city: 'Marrakech',
    venue: 'Salle omnisports municipale',
    starts_on: addDays(day, 28),
    ends_on: addDays(day, 29),
    registration_deadline: localToIso(`${addDays(day, 23)}T23:59`),
    weigh_in_tolerance_kg: 0.5,
    status: 'registration_open',
    description: 'Open régional ouvert à tous les clubs.',
  })
  addCategories(open, null)
  ;[0, 1, 2, 4, 6, 7, 8, 10, 11, 12, 14, 15, 18, 19, 20, 21].forEach((index) =>
    register(open, index),
  )
  // Birth date corrected after he registered: 9 years old, no category fits.
  register(open, 23)

  /* 2. Draft: no category yet, so it cannot open. */
  tournament({
    id: 2,
    name: 'Coupe du Souss de K-1 2027',
    discipline: 'k1',
    city: 'Agadir',
    starts_on: addDays(day, 91),
    registration_deadline: localToIso(`${addDays(day, 84)}T23:59`),
    status: 'draft',
    created_at: stamp(2),
    updated_at: stamp(2),
  })

  /* 3. Registrations closed, deadline passed, one forfeit. */
  const closed = tournament({
    id: 3,
    name: 'Gala de Casablanca de Muay-thaï',
    discipline: 'muay_thai',
    city: 'Casablanca',
    venue: 'Complexe Mohammed V',
    starts_on: addDays(day, 12),
    registration_deadline: localToIso(`${addDays(day, -1)}T20:00`),
    weigh_in_tolerance_kg: 0.5,
    status: 'registration_closed',
  })
  addCategories(closed, ['juniors', 'seniors'])
  ;[0, 2, 3, 6, 9, 11, 13, 16, 19].forEach((index) => register(closed, index))
  register(closed, 7, { fields: { status: 'withdrawn' } })

  /* 4. Weigh-in in progress. */
  const weighIn = tournament({
    id: 4,
    name: 'Championnat régional de Rabat de Kickboxing',
    discipline: 'kickboxing',
    city: 'Rabat',
    venue: 'Salle Ibn Yassine',
    starts_on: day,
    ends_on: addDays(day, 1),
    registration_deadline: localToIso(`${addDays(day, -6)}T23:59`),
    weigh_in_tolerance_kg: 0.5,
    status: 'weigh_in',
    description: 'Pesée officielle le matin du premier jour, de 8 h à 11 h.',
    created_at: stamp(40),
    updated_at: stamp(1),
  })
  addCategories(weighIn, ['juniors', 'seniors'])
  const seniorM635 = byName(weighIn, 'Seniors Masculin -63,5 kg')
  // Within limits.
  register(weighIn, 0, { fields: weighed(62.9, 55) })
  register(weighIn, 2, { fields: weighed(55.8, 50) })
  register(weighIn, 7, { fields: weighed(74.6, 45) })
  register(weighIn, 11, { fields: weighed(64.3, 40) })
  // Above the maximum (tolerance included): decision to take.
  register(weighIn, 12, { fields: weighed(65.3, 20), category: seniorM635 })
  // Below the minimum: decision to take.
  register(weighIn, 6, {
    declared: 61.8,
    category: seniorM635,
    fields: weighed(59.4, 12),
  })
  // Below the minimum, kept in his category (fights up).
  register(weighIn, 19, {
    declared: 57.9,
    category: byName(weighIn, 'Seniors Masculin -60 kg'),
    fields: weighed(56.6, 35, {
      kept_in_category_at: toIso(new Date(now.getTime() - 33 * 60_000)),
    }),
  })
  // Absent at the weigh-in.
  register(weighIn, 10, { fields: { status: 'withdrawn' } })
  // Weighed far above, then disqualified (weight kept).
  register(weighIn, 1, {
    fields: weighed(71.9, 25, { status: 'disqualified' }),
  })
  // Still to weigh.
  ;[3, 4, 5, 8, 9, 13, 16, 18].forEach((index) => register(weighIn, index))

  /* 5, 6, 7. Later phases (read only here). */
  const drawn = tournament({
    id: 5,
    name: 'Open d’Agadir de Boxe anglaise',
    discipline: 'boxing',
    city: 'Agadir',
    starts_on: addDays(day, 4),
    weigh_in_tolerance_kg: 0.2,
    status: 'drawn',
  })
  addCategories(drawn, ['seniors'], ['male'])
  ;[0, 3, 6, 14].forEach((index) =>
    register(drawn, index, {
      fields: weighed(roster[index].fighter.weight_kg, 60 * 24),
    }),
  )

  const live = tournament({
    id: 6,
    name: 'Coupe de Fès de MMA',
    discipline: 'mma',
    city: 'Fès',
    venue: 'Palais des sports',
    starts_on: day,
    ends_on: addDays(day, 1),
    status: 'in_progress',
  })
  addCategories(live, ['seniors'])
  ;[2, 17, 18, 11].forEach((index) =>
    register(live, index, {
      fields: weighed(roster[index].fighter.weight_kg, 60 * 5),
    }),
  )

  const past = tournament({
    id: 7,
    name: 'Open de Marrakech de Kickboxing 2026',
    discipline: 'kickboxing',
    city: 'Marrakech',
    venue: 'Salle omnisports municipale',
    starts_on: addDays(day, -60),
    ends_on: addDays(day, -59),
    weigh_in_tolerance_kg: 0.5,
    status: 'completed',
    created_at: stamp(120),
    updated_at: stamp(59),
  })
  addCategories(past, ['juniors', 'seniors'])
  ;[0, 1, 4, 7, 12, 13].forEach((index) =>
    register(past, index, {
      fields: weighed(roster[index].fighter.weight_kg, 60 * 24 * 60),
    }),
  )

  return db
}

/** Self-check used by the tests: fixture categories never overlap. */
export function fixturesOverlap(db) {
  for (const t of db.tournaments) {
    const list = sortCategories(
      db.categories.filter((c) => c.tournament_id === t.id),
    )
    for (let i = 0; i < list.length; i += 1)
      for (let j = i + 1; j < list.length; j += 1)
        if (categoriesOverlap(list[i], list[j])) return [list[i], list[j]]
  }
  return null
}
