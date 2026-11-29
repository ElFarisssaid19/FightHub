import { toFieldErrors } from '../lib/api'

/**
 * An Axios-like error as the interceptors leave it (422 errors mapped to
 * `fieldErrors`), for mocked API functions.
 */
export function apiError(status, data = {}) {
  const error = new Error(`Request failed with status code ${status}`)
  error.isAxiosError = true
  error.response = { status, data }
  if (status === 422) error.fieldErrors = toFieldErrors(data.errors)
  return error
}

/** A 422 validation error with one message per field. */
export function validationError(errors, message) {
  const fields = Object.fromEntries(
    Object.entries(errors).map(([field, text]) => [field, [text]]),
  )
  return apiError(422, {
    message: message ?? Object.values(errors)[0],
    errors: fields,
  })
}
