import axios from 'axios'

/** Base URL of the Laravel backend, without the /api prefix. */
export const API_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:8010'
).replace(/\/+$/, '')

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete'])
const XSRF_COOKIE = 'XSRF-TOKEN'

/**
 * Axios instance for the FightHub API (Laravel Sanctum, SPA cookie auth).
 *
 * - withCredentials: send the session cookie to the API (other port = other origin).
 * - withXSRFToken: copy the XSRF-TOKEN cookie into the X-XSRF-TOKEN header
 *   even though the request is cross-origin.
 */
export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

function hasXsrfCookie() {
  return document.cookie
    .split(';')
    .some((cookie) => cookie.trim().startsWith(`${XSRF_COOKIE}=`))
}

let pendingCsrfRequest = null

/**
 * Make sure the XSRF-TOKEN cookie exists by calling /sanctum/csrf-cookie.
 * Concurrent calls share the same request.
 *
 * @param {{ force?: boolean }} [options] force: refresh the cookie even if present
 */
export function ensureCsrfCookie({ force = false } = {}) {
  if (!force && hasXsrfCookie()) {
    return Promise.resolve()
  }

  pendingCsrfRequest ??= api
    .get('/sanctum/csrf-cookie', { baseURL: API_URL, skipCsrf: true })
    .finally(() => {
      pendingCsrfRequest = null
    })

  return pendingCsrfRequest
}

// Fetch the CSRF cookie before any mutating request (POST, PUT, PATCH, DELETE).
api.interceptors.request.use(async (config) => {
  const method = config.method?.toLowerCase()

  if (MUTATING_METHODS.has(method) && !config.skipCsrf) {
    await ensureCsrfCookie()
  }

  return config
})

// 419 = CSRF token mismatch (expired session): refresh the cookie and retry once.
api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error

  if (response?.status === 419 && config && !config.csrfRetried) {
    config.csrfRetried = true
    await ensureCsrfCookie({ force: true })

    return api(config)
  }

  return Promise.reject(error)
})
