/** API users (UserResource shape) for the tests. */
export const SUPER_ADMIN = {
  id: 1,
  name: 'Leïla Bennani',
  email: 'admin@fighthub.test',
  phone: null,
  role: 'super_admin',
  role_label: 'Super administrateur',
  club: null,
  created_at: '2026-11-28T12:00:00+01:00',
}

export const COACH = {
  id: 2,
  name: 'Youssef El Amrani',
  email: 'coach@fighthub.test',
  phone: '0612345678',
  role: 'coach',
  role_label: 'Coach',
  club: {
    id: 1,
    name: 'Atlas Fight Club',
    slug: 'atlas-fight-club',
    city: 'Marrakech',
  },
  created_at: '2026-11-28T12:00:00+01:00',
}
