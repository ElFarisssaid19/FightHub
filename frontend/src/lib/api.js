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

/**
 * App-level reactions to API errors, registered once by <ApiBridge> (it has
 * access to the query cache and the toasts).
 *
 * - onUnauthorized(): the session is gone (401): clear the current user.
 * - onTooManyRequests(message): rate limited (429): tell the user.
 */
const handlers = { onUnauthorized: null, onTooManyRequests: null }

/** Register the error handlers; returns a function that removes them. */
export function configureApiHandlers(next) {
  Object.assign(handlers, next)
  return () => {
    for (const key of Object.keys(next)) handlers[key] = null
  }
}

/**
 * Laravel 422 errors as `{ field: firstMessage }` (nested fields keep their
 * dotted name, e.g. "new_club.name").
 */
export function toFieldErrors(errors) {
  if (!errors || typeof errors !== 'object') return {}

  return Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => [
      field,
      Array.isArray(messages) ? messages[0] : String(messages),
    ]),
  )
}

const NETWORK_MESSAGE =
  'Le serveur ne répond pas. Vérifiez votre connexion et réessayez.'
const RATE_LIMIT_MESSAGE =
  'Trop de tentatives. Veuillez réessayer dans quelques instants.'

/**
 * French message to show for a failed request: the API message when there is
 * one, otherwise `fallback`.
 */
export function errorMessage(error, fallback = 'Une erreur est survenue.') {
  if (!error?.response) return error?.isAxiosError ? NETWORK_MESSAGE : fallback
  return error.response.data?.message || fallback
}

api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error
  const status = response?.status

  // 419 = CSRF token mismatch (expired session): refresh the cookie and retry once.
  if (status === 419 && config && !config.csrfRetried) {
    config.csrfRetried = true
    await ensureCsrfCookie({ force: true })

    return api(config)
  }

  if (status === 401 && !config?.skipAuthHandler) {
    handlers.onUnauthorized?.()
  }

  if (status === 422) {
    error.fieldErrors = toFieldErrors(response.data?.errors)
  }

  if (status === 429) {
    handlers.onTooManyRequests?.(response.data?.message || RATE_LIMIT_MESSAGE)
  }

  return Promise.reject(error)
})
