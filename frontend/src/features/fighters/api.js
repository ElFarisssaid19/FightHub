import { api } from '../../lib/api'

/** Keep only the filters that are set (empty strings and null dropped). */
export function cleanParams(params) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value != null && value !== 'all',
    ),
  )
}

/**
 * Multipart body for a fighter with a photo (null fields are left out, the
 * cropped photo is sent as `photo`).
 */
function toFormData(payload, photo) {
  const body = new FormData()
  for (const [key, value] of Object.entries(payload)) {
    if (value !== null && value !== undefined) body.append(key, String(value))
  }
  body.append('photo', photo, 'photo.jpg')
  return body
}

/**
 * Paginated fighters, scoped by the API to the user's role.
 *
 * @param {Record<string, string | number>} filters search, sex, level, age_min, age_max, weight_min, weight_max, club_id, archived, sort, direction, page, per_page
 * @returns {Promise<{ data: object[], meta: { current_page: number, last_page: number, total: number } }>}
 */
export async function fetchFighters(filters) {
  const { data } = await api.get('/fighters', { params: cleanParams(filters) })
  return data
}

export async function fetchFighter(id) {
  const { data } = await api.get(`/fighters/${id}`)
  return data.data
}

/** The tournaments the fighter is registered in. */
export async function fetchFighterRegistrations(id) {
  const { data } = await api.get(`/fighters/${id}/registrations`)
  return data.data
}

/**
 * Create a fighter; with a photo (Blob) the request is multipart.
 *
 * @param {{ payload: object, photo?: Blob | null }} input
 */
export async function createFighter({ payload, photo }) {
  const { data } = await api.post(
    '/fighters',
    photo ? toFormData(payload, photo) : payload,
  )
  return data.data
}

/**
 * Update a fighter. A new birth date or sex can move them to another
 * category in the tournaments not drawn yet: `categoryChanges` lists them
 * (contract phase 4, section 11; empty when nothing changed).
 *
 * @returns {Promise<{ fighter: object, categoryChanges: { registration_id: number, tournament: { id: number, name: string }, from: { id: number, name: string } | null, to: { id: number, name: string } | null }[] }>}
 */
export async function updateFighter({ id, payload }) {
  const { data } = await api.put(`/fighters/${id}`, payload)
  return { fighter: data.data, categoryChanges: data.category_changes ?? [] }
}

/** Replace the fighter's photo (Blob, already cropped to a square). */
export async function uploadFighterPhoto({ id, photo }) {
  const body = new FormData()
  body.append('photo', photo, 'photo.jpg')
  const { data } = await api.post(`/fighters/${id}/photo`, body)
  return data.data
}

/** Archive (soft delete) a fighter. */
export async function archiveFighter(id) {
  const { data } = await api.delete(`/fighters/${id}`)
  return data.data
}

export async function restoreFighter(id) {
  const { data } = await api.post(`/fighters/${id}/restore`)
  return data.data
}
