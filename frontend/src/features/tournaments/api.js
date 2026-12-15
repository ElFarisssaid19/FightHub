import { api } from '../../lib/api'
import { cleanParams } from '../fighters/api'

/*
 * Phase 4 endpoints (docs/contracts/phase-4.md). Super admin routes live under
 * /admin, coach routes at the root. Functions return the API body untouched
 * when it carries keys next to `data` (reassignment, status_counts,
 * reinstatement), `data` otherwise.
 */

const admin = (id) => `/admin/tournaments/${id}`

/* Super admin: tournaments */

/** @returns {Promise<{ data: object[], meta: object, status_counts: object[] }>} */
export async function fetchAdminTournaments(filters) {
  const { data } = await api.get('/admin/tournaments', {
    params: cleanParams(filters),
  })
  return data
}

export async function fetchAdminTournament(id) {
  const { data } = await api.get(admin(id))
  return data.data
}

export async function createTournament(payload) {
  const { data } = await api.post('/admin/tournaments', payload)
  return data.data
}

/** @returns {Promise<{ data: object, reassignment: object | null }>} */
export async function updateTournament({ id, payload }) {
  const { data } = await api.put(admin(id), payload)
  return data
}

export async function deleteTournament(id) {
  await api.delete(admin(id))
}

export async function transitionTournament({ id, status }) {
  const { data } = await api.post(`${admin(id)}/transition`, { status })
  return data.data
}

/* Super admin: categories */

export async function fetchCategoryPresets() {
  const { data } = await api.get('/admin/category-presets')
  return data.data
}

/** @returns {Promise<{ data: object, reassignment: object }>} */
export async function createCategory({ tournamentId, payload }) {
  const { data } = await api.post(`${admin(tournamentId)}/categories`, payload)
  return data
}

/** @returns {Promise<{ data: object, reassignment: object }>} */
export async function updateCategory({ tournamentId, id, payload }) {
  const { data } = await api.put(
    `${admin(tournamentId)}/categories/${id}`,
    payload,
  )
  return data
}

export async function deleteCategory({ tournamentId, id }) {
  await api.delete(`${admin(tournamentId)}/categories/${id}`)
}

/** @returns {Promise<{ data: { created: object[], skipped: object[], summary: object }, reassignment: object }>} */
export async function generateCategories({ tournamentId, payload }) {
  const { data } = await api.post(
    `${admin(tournamentId)}/categories/generate`,
    payload,
  )
  return data
}

export async function reorderCategories({ tournamentId, ids }) {
  const { data } = await api.put(`${admin(tournamentId)}/categories/order`, {
    ids,
  })
  return data.data
}

/* Super admin: registrations and weigh-in */

export async function fetchAdminRegistrations(tournamentId, filters) {
  const { data } = await api.get(`${admin(tournamentId)}/registrations`, {
    params: cleanParams(filters),
  })
  return data
}

const registrationPath = (tournamentId, id, action) =>
  `${admin(tournamentId)}/registrations/${id}${action ? `/${action}` : ''}`

export async function updateAdminRegistration({ tournamentId, id, weight }) {
  const { data } = await api.put(registrationPath(tournamentId, id), {
    declared_weight_kg: weight,
  })
  return data.data
}

/** 204 (deleted) gives null, 200 (withdrawn) the registration. */
export async function removeAdminRegistration({ tournamentId, id }) {
  const { data } = await api.delete(registrationPath(tournamentId, id))
  return data?.data ?? null
}

export async function disqualifyRegistration({ tournamentId, id }) {
  const { data } = await api.post(
    registrationPath(tournamentId, id, 'disqualify'),
  )
  return data.data
}

/** @returns {Promise<{ data: object, reinstatement: object }>} */
export async function reinstateRegistration({ tournamentId, id }) {
  const { data } = await api.post(
    registrationPath(tournamentId, id, 'reinstate'),
  )
  return data
}

/** Weigh-in result (contract 5.6). */
export async function weighRegistration({ tournamentId, id, weight }) {
  const { data } = await api.post(registrationPath(tournamentId, id, 'weigh'), {
    weighed_weight_kg: weight,
  })
  return data.data
}

export async function moveRegistration({ tournamentId, id, categoryId }) {
  const { data } = await api.post(registrationPath(tournamentId, id, 'move'), {
    category_id: categoryId,
  })
  return data.data
}

export async function keepRegistration({ tournamentId, id }) {
  const { data } = await api.post(registrationPath(tournamentId, id, 'keep'))
  return data.data
}

export async function markAbsent({ tournamentId, id }) {
  const { data } = await api.post(registrationPath(tournamentId, id, 'absent'))
  return data.data
}

export async function undoWeigh({ tournamentId, id }) {
  const { data } = await api.post(
    registrationPath(tournamentId, id, 'undo-weigh'),
  )
  return data.data
}

export async function fetchWeighInProgress(tournamentId) {
  const { data } = await api.get(`${admin(tournamentId)}/weigh-in/progress`)
  return data.data
}

/* Coach */

export async function fetchCoachTournaments(filters) {
  const { data } = await api.get('/tournaments', {
    params: cleanParams(filters),
  })
  return data
}

export async function fetchCoachTournament(id) {
  const { data } = await api.get(`/tournaments/${id}`)
  return data.data
}

const coachRegistration = (tournamentId, id) =>
  `/tournaments/${tournamentId}/registrations/${id}`

export async function updateCoachRegistration({ tournamentId, id, weight }) {
  const { data } = await api.put(coachRegistration(tournamentId, id), {
    declared_weight_kg: weight,
  })
  return data.data
}

export async function removeCoachRegistration({ tournamentId, id }) {
  const { data } = await api.delete(coachRegistration(tournamentId, id))
  return data?.data ?? null
}

/* Both roles: preview and bulk registration (scope "admin" or "coach") */

const registrationsBase = (scope, tournamentId) =>
  scope === 'admin'
    ? `${admin(tournamentId)}/registrations`
    : `/tournaments/${tournamentId}/registrations`

/**
 * Category each fighter would get, nothing saved.
 *
 * @param {{ scope: 'admin' | 'coach', tournamentId: number, registrations: { fighter_id: number, declared_weight_kg: string }[] }} input
 */
export async function previewRegistrations({
  scope,
  tournamentId,
  registrations,
  signal,
}) {
  const { data } = await api.post(
    `${registrationsBase(scope, tournamentId)}/preview`,
    { registrations },
    { signal },
  )
  return data.data
}

export async function registerFighters({ scope, tournamentId, registrations }) {
  const { data } = await api.post(registrationsBase(scope, tournamentId), {
    registrations,
  })
  return data.data
}
