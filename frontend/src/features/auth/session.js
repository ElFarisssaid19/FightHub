/**
 * Set while the user signs out on purpose, so the auth guard sends them to
 * /login without a "redirect" back to the page they left. An expired session
 * (401) keeps the page to return to.
 */
let signedOut = false

export function markSignedOut() {
  signedOut = true
}

export function clearSignedOut() {
  signedOut = false
}

export function wasSignedOut() {
  return signedOut
}

/**
 * Where to go after signing in: the `redirect` parameter when it points
 * inside the app (never another site), otherwise the dashboard.
 */
export function safeRedirect(value) {
  return typeof value === 'string' &&
    value.startsWith('/app') &&
    !value.startsWith('//')
    ? value
    : '/app'
}

/** /login?redirect=… for the given location. */
export function loginPath(location) {
  const target = `${location.pathname}${location.search}`
  return target === '/app' || target === '/app/'
    ? '/login'
    : `/login?redirect=${encodeURIComponent(target)}`
}
