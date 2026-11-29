import { api } from '../../lib/api'

/**
 * Dashboard figures: clubs, coaches, fighters, usable invite codes and
 * tournaments by status.
 */
export async function fetchAdminStats() {
  const { data } = await api.get('/admin/stats')
  return data.data
}
