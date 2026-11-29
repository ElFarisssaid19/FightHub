import { api } from '../../lib/api'

/**
 * Paginated invite codes (newest first).
 *
 * @param {{ status?: string, search?: string, club_id?: string|number, page?: number }} filters
 * @returns {Promise<{ data: object[], meta: { current_page: number, last_page: number, total: number } }>}
 */
export async function fetchInviteCodes(filters) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== '' && value != null && value !== 'all',
    ),
  )
  const { data } = await api.get('/admin/invite-codes', { params })
  return data
}

/**
 * @param {{ club_id?: number, new_club?: { name: string, city: string }, quantity: number, expires_at: string | null }} payload
 * @returns {Promise<object[]>} the generated codes
 */
export async function generateInviteCodes(payload) {
  const { data } = await api.post('/admin/invite-codes', payload)
  return data.data
}

export async function revokeInviteCode(id) {
  const { data } = await api.post(`/admin/invite-codes/${id}/revoke`)
  return data.data
}

/** Every club as `{ id, name, city }`. */
export async function fetchClubOptions() {
  const { data } = await api.get('/admin/clubs/options')
  return data.data
}
