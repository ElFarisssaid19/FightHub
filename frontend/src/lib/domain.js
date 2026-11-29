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
