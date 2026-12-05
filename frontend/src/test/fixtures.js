/** API objects (resource shapes) for the fighter and club tests. */

export const ATLAS = {
  id: 1,
  name: 'Atlas Fight Club',
  city: 'Marrakech',
  logo_url: null,
}

/** A FighterResource. */
export function fighter(overrides = {}) {
  return {
    id: 7,
    first_name: 'Yassine',
    last_name: 'El Amrani',
    full_name: 'Yassine El Amrani',
    birth_date: '2006-03-14',
    age: 20,
    sex: 'male',
    sex_label: 'Masculin',
    weight_kg: 62.5,
    height_cm: 175,
    level: 'intermediate',
    level_label: 'Intermédiaire',
    license_number: 'LIC-001',
    photo_url: null,
    photo_thumb_url: null,
    record: { wins: 12, losses: 3, draws: 1, text: '12-3-1' },
    club: ATLAS,
    notes: 'Garde à gauche.',
    archived_at: null,
    created_at: '2026-11-20T10:00:00+01:00',
    updated_at: '2026-11-20T10:00:00+01:00',
    ...overrides,
  }
}

/** A paginated API page. */
export function page(data, meta = {}) {
  return {
    data,
    meta: { current_page: 1, last_page: 1, total: data.length, ...meta },
  }
}

/** A ClubResource with coaches and counts. */
export function club(overrides = {}) {
  return {
    ...ATLAS,
    slug: 'atlas-fight-club',
    phone: '0524000000',
    counts: {
      coaches: 2,
      active_coaches: 2,
      fighters: 14,
      archived_fighters: 1,
      usable_invite_codes: 1,
    },
    coaches: [
      {
        id: 2,
        name: 'Youssef El Amrani',
        email: 'coach@fighthub.test',
        phone: '0612345678',
        role: 'coach',
        role_label: 'Coach',
        deactivated_at: null,
        created_at: '2026-11-28T12:00:00+01:00',
      },
      {
        id: 3,
        name: 'Amine Tazi',
        email: 'coach2@fighthub.test',
        phone: null,
        role: 'coach',
        role_label: 'Coach',
        deactivated_at: null,
        created_at: '2026-11-28T12:00:00+01:00',
      },
    ],
    created_at: '2026-11-28T12:00:00+01:00',
    updated_at: '2026-11-28T12:00:00+01:00',
    ...overrides,
  }
}

/** GET /my-club/stats. */
export const MY_CLUB_STATS = {
  active: 14,
  archived: 1,
  by_sex: [
    { value: 'male', label: 'Masculin', count: 9 },
    { value: 'female', label: 'Féminin', count: 5 },
  ],
  by_level: [
    { value: 'beginner', label: 'Débutant', count: 6 },
    { value: 'intermediate', label: 'Intermédiaire', count: 5 },
    { value: 'advanced', label: 'Avancé', count: 3 },
  ],
  by_age_group: [
    {
      key: 'benjamins',
      label: 'Benjamins',
      age_min: 10,
      age_max: 11,
      count: 2,
    },
    { key: 'minimes', label: 'Minimes', age_min: 12, age_max: 13, count: 3 },
    { key: 'cadets', label: 'Cadets', age_min: 14, age_max: 15, count: 4 },
    { key: 'juniors', label: 'Juniors', age_min: 16, age_max: 17, count: 2 },
    { key: 'seniors', label: 'Seniors', age_min: 18, age_max: 40, count: 3 },
    { key: 'veterans', label: 'Vétérans', age_min: 41, age_max: 60, count: 0 },
    {
      key: 'other',
      label: 'Hors catégorie',
      age_min: null,
      age_max: null,
      count: 0,
    },
  ],
}
