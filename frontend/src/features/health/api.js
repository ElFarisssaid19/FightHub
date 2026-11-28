import { api } from '../../lib/api'

/**
 * @typedef {object} Health
 * @property {'ok' | 'degraded'} status
 * @property {string} app
 * @property {string} time ISO 8601, application timezone (Africa/Casablanca)
 * @property {'ok' | 'error'} database
 */

/**
 * GET /api/health. A 503 still carries a valid body (database down),
 * so it is returned instead of being thrown.
 *
 * @returns {Promise<Health>}
 */
export async function fetchHealth() {
  const { data } = await api.get('/health', {
    validateStatus: (status) => status === 200 || status === 503,
  })

  return data
}
