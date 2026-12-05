import { api } from '../../lib/api'
import { cleanParams } from '../fighters/api'

function logoBody(logo) {
  const body = new FormData()
  body.append('logo', logo)
  return body
}

/**
 * Paginated clubs with their counts, and every city that has a club.
 *
 * @returns {Promise<{ data: object[], meta: object, cities: string[] }>}
 */
export async function fetchClubs(filters) {
  const { data } = await api.get('/admin/clubs', {
    params: cleanParams(filters),
  })
  return data
}

/** A club with its coaches and counts. */
export async function fetchClub(id) {
  const { data } = await api.get(`/admin/clubs/${id}`)
  return data.data
}

export async function createClub(payload) {
  const { data } = await api.post('/admin/clubs', payload)
  return data.data
}

export async function updateClub({ id, payload }) {
  const { data } = await api.put(`/admin/clubs/${id}`, payload)
  return data.data
}

export async function deleteClub(id) {
  await api.delete(`/admin/clubs/${id}`)
}

/** Replace a club's logo (File or Blob). */
export async function uploadClubLogo({ id, logo }) {
  const { data } = await api.post(`/admin/clubs/${id}/logo`, logoBody(logo))
  return data.data
}

export async function deactivateCoach(id) {
  const { data } = await api.post(`/admin/coaches/${id}/deactivate`)
  return data.data
}

export async function reactivateCoach(id) {
  const { data } = await api.post(`/admin/coaches/${id}/reactivate`)
  return data.data
}

/* Coach: their own club. */

export async function fetchMyClub() {
  const { data } = await api.get('/my-club')
  return data.data
}

export async function updateMyClub(payload) {
  const { data } = await api.put('/my-club', payload)
  return data.data
}

export async function uploadMyClubLogo(logo) {
  const { data } = await api.post('/my-club/logo', logoBody(logo))
  return data.data
}

/** Fighters of the coach's club by sex, level and age group. */
export async function fetchMyClubStats() {
  const { data } = await api.get('/my-club/stats')
  return data.data
}
