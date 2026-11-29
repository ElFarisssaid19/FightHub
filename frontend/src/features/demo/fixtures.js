/*
 * FAKE DATA for Phase 1B (design only). Fictional fighters and clubs (the clubs
 * match the backend demo seeder). Replaced by API data from Phase 3 on.
 * Never shown as real statistics on the public landing.
 */

export const DEMO_FIGHTERS = [
  {
    id: 1,
    name: 'Yassine Amrani',
    club: 'Atlas Fight Club',
    age: 16,
    weight: 59.4,
    level: 'intermediate',
    record: { wins: 9, losses: 2, draws: 1 },
    corner: 'red',
  },
  {
    id: 2,
    name: 'Karim Benali',
    club: 'Casa Kick Team',
    age: 17,
    weight: 59.8,
    level: 'advanced',
    record: { wins: 14, losses: 3, draws: 0 },
    corner: 'blue',
  },
  {
    id: 3,
    name: 'Salma Idrissi',
    club: 'Rabat Warriors',
    age: 15,
    weight: 51.2,
    level: 'beginner',
    record: { wins: 3, losses: 1, draws: 0 },
  },
]

export const DEMO_BOUTS = [
  {
    id: 'b12',
    number: 12,
    round: 'Demi-finale',
    category: { ageGroup: 'Cadets', sex: 'male', limit: 60 },
    red: { name: 'Yassine Amrani', club: 'Atlas Fight Club', weight: 59.4 },
    blue: { name: 'Karim Benali', club: 'Casa Kick Team', weight: 59.8 },
    status: 'pending',
  },
  {
    id: 'b13',
    number: 13,
    round: 'Demi-finale',
    category: { ageGroup: 'Cadets', sex: 'male', limit: 60 },
    red: { name: 'Hamza Ouazzani', club: 'Souss Combat Agadir', weight: 58.9 },
    blue: { name: 'Mehdi Alaoui', club: 'Fès Fighting Academy', weight: 59.6 },
    status: 'completed',
    winner: 'blue',
    method: 'ko',
  },
  {
    id: 'b14',
    number: 14,
    round: 'Quart de finale',
    category: { ageGroup: 'Juniors', sex: 'female', limit: 52 },
    red: { name: 'Salma Idrissi', club: 'Rabat Warriors', weight: 51.2 },
    blue: null,
    status: 'bye',
  },
]

export const DEMO_STATS = [
  {
    id: 'fighters',
    label: 'Combattants inscrits',
    value: 214,
    delta: { value: 38, label: 'cette semaine' },
    trend: [120, 132, 140, 151, 168, 176, 190, 214],
  },
  {
    id: 'weighed',
    label: 'Pesés',
    value: 162,
    delta: { value: 24, label: 'depuis hier' },
    trend: [0, 12, 40, 71, 98, 120, 141, 162],
  },
  {
    id: 'categories',
    label: 'Catégories ouvertes',
    value: 36,
  },
  {
    id: 'average',
    label: 'Poids moyen',
    value: 61.7,
    decimals: 1,
    unit: 'kg',
  },
]

export const DEMO_REGISTRATIONS = {
  labels: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10'],
  values: [8, 14, 11, 22, 19, 28, 34, 31, 42, 47],
}

export const DEMO_DISCIPLINES = [
  { id: 'kickboxing', label: 'Kickboxing', value: 118 },
  { id: 'k1', label: 'K-1', value: 61 },
  { id: 'other', label: 'Muay-thaï et MMA', value: 35 },
]

export const DEMO_BRACKET = {
  semis: [
    {
      id: 'sf1',
      slots: [
        { name: 'Y. Amrani', corner: 'red' },
        { name: 'K. Benali', corner: 'blue', winner: true },
      ],
    },
    {
      id: 'sf2',
      slots: [
        { name: 'H. Ouazzani', corner: 'red' },
        { name: 'M. Alaoui', corner: 'blue', winner: true },
      ],
    },
  ],
  champion: 'K. Benali',
}

/* Wins by corner this season: red and blue carry their meaning here. */
export const DEMO_CORNER_WINS = [
  {
    id: 'red',
    label: 'Coin rouge',
    value: 58,
    color: 'var(--color-corner-red)',
  },
  {
    id: 'blue',
    label: 'Coin bleu',
    value: 49,
    color: 'var(--color-corner-blue)',
  },
]

/* Categories whose champion is known (gold: winners). */
export const DEMO_TITLES = { awarded: 9, total: 36 }
