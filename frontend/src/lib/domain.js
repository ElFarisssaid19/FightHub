/*
 * French labels and visual tones for the domain enums. Values mirror the
 * backend enums (backend/app/Enums) so later phases can map API data directly.
 *
 * Tones: neutral | bright | success | warning | danger | info | gold
 */

export const ROLES = {
  super_admin: 'Super administrateur',
  coach: 'Coach',
}

/* Stamp tones (clear-frosted slabs only). */
export const INVITE_CODE_STATUS = {
  usable: { label: 'Disponible', tone: 'success' },
  used: { label: 'Utilisé', tone: 'info' },
  expired: { label: 'Expiré', tone: 'warning' },
  revoked: { label: 'Révoqué', tone: 'danger' },
}

export const TOURNAMENT_STATUS = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  registration_open: { label: 'Inscriptions ouvertes', tone: 'bright' },
  registration_closed: { label: 'Inscriptions clôturées', tone: 'warning' },
  weigh_in: { label: 'Pesée', tone: 'info' },
  drawn: { label: 'Tirage effectué', tone: 'info' },
  in_progress: { label: 'En cours', tone: 'success' },
  completed: { label: 'Terminé', tone: 'neutral' },
}

export const REGISTRATION_STATUS = {
  registered: { label: 'Inscrit', tone: 'neutral' },
  weighed_in: { label: 'Pesé', tone: 'success' },
  withdrawn: { label: 'Forfait', tone: 'warning' },
  disqualified: { label: 'Disqualifié', tone: 'danger' },
}

export const BOUT_STATUS = {
  pending: { label: 'À disputer', tone: 'neutral' },
  completed: { label: 'Terminé', tone: 'success' },
  bye: { label: 'Exempt', tone: 'info' },
}

export const BOUT_METHOD = {
  decision: { label: 'Décision', short: 'Décision' },
  ko: { label: 'KO', short: 'KO' },
  tko: { label: 'KO technique', short: 'KO tech.' },
  walkover: { label: 'Forfait', short: 'Forfait' },
  disqualification: { label: 'Disqualification', short: 'Disq.' },
}

export const FIGHTER_LEVEL = {
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  advanced: 'Avancé',
}

export const SEX = {
  male: { label: 'Masculin', short: 'M' },
  female: { label: 'Féminin', short: 'F' },
}

export const CORNER = {
  red: 'Coin rouge',
  blue: 'Coin bleu',
}

export const DISCIPLINE = {
  kickboxing: 'Kickboxing',
  k1: 'K-1',
  muay_thai: 'Muay-thaï',
  boxing: 'Boxe anglaise',
  mma: 'MMA',
}

/* Tournament workflow, in order (stepper). Phase 5 and 6 steps come later. */
export const TOURNAMENT_WORKFLOW = [
  { status: 'draft' },
  { status: 'registration_open' },
  { status: 'registration_closed' },
  { status: 'weigh_in' },
  { status: 'drawn', later: 'Phase 5' },
  { status: 'in_progress', later: 'Phase 5' },
  { status: 'completed', later: 'Phase 6' },
]

/**
 * What a status change means, shown in its confirmation (the button label
 * itself comes from the API `transitions`). Keyed "from>to".
 */
export const TRANSITION_EFFECTS = {
  'draft>registration_open':
    'Le tournoi devient visible pour les coachs, qui pourront inscrire leurs combattants jusqu’à la date limite.',
  'registration_open>registration_closed':
    'Les coachs ne pourront plus inscrire de combattants. Un retrait passera l’inscription en forfait. Vous pourrez toujours ajouter des retardataires.',
  'registration_closed>registration_open':
    'Les coachs pourront de nouveau inscrire leurs combattants jusqu’à la date limite.',
  'registration_closed>weigh_in':
    'Les dates, la discipline, la date limite, la tolérance et les catégories seront verrouillées. L’écran de pesée s’ouvre.',
  'weigh_in>registration_closed':
    'La pesée s’arrête et les catégories redeviennent modifiables. Les absents déjà déclarés restent forfaits.',
}

/** Coach tournament list groups (`list_group`), in display order. */
export const LIST_GROUP = {
  registration_open: 'Inscriptions ouvertes',
  upcoming: 'À venir',
  past: 'Passés',
}

/** `weight_check` of a weighed registration (Badge tones). */
export const WEIGHT_CHECK = {
  within_limits: { label: 'Dans les limites', tone: 'success' },
  below_minimum: { label: 'Sous la limite basse', tone: 'info' },
  above_maximum: { label: 'Au-dessus de la limite', tone: 'danger' },
  no_category: { label: 'Sans catégorie', tone: 'warning' },
}

/** Status filter of the registrations list (API values). */
export const REGISTRATION_FILTERS = [
  { value: '', label: 'Tous les statuts' },
  { value: 'active', label: 'Actifs (inscrits ou pesés)' },
  { value: 'registered', label: 'Inscrits, à peser' },
  { value: 'weighed_in', label: 'Pesés' },
  { value: 'pending_decision', label: 'Décision à prendre' },
  { value: 'kept', label: 'Maintenus dans leur catégorie' },
  { value: 'withdrawn', label: 'Forfaits' },
  { value: 'disqualified', label: 'Disqualifiés' },
]

/** Sort options of the registrations list (API values). */
export const REGISTRATION_SORTS = [
  { value: 'name', label: 'Nom (A à Z)' },
  { value: 'category', label: 'Catégorie' },
  { value: 'club', label: 'Club' },
  { value: 'newest', label: 'Inscrits récemment' },
]
