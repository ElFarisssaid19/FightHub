import { api } from '../../lib/api'

/** The signed-in user, or null when signed out (401). */
export async function fetchMe() {
  try {
    const { data } = await api.get('/auth/me', { skipAuthHandler: true })
    return data.data
  } catch (error) {
    if (error.response?.status === 401) return null
    throw error
  }
}

/** @param {{ email: string, password: string, remember: boolean }} credentials */
export async function login(credentials) {
  const { data } = await api.post('/auth/login', credentials)
  return data.data
}

export async function logout() {
  await api.post('/auth/logout')
}

/** @param {{ code: string, name: string, email: string, phone: string, password: string, password_confirmation: string }} payload */
export async function register(payload) {
  const { data } = await api.post('/auth/register', payload)
  return data.data
}

/** Club of a usable invite code: `{ code, club: { name, city } }`. */
export async function checkInviteCode(code) {
  const { data } = await api.get('/invite-codes/check', { params: { code } })
  return data.data
}

/** @returns {Promise<string>} the (identical whatever the e-mail) confirmation */
export async function forgotPassword(email) {
  const { data } = await api.post('/auth/forgot-password', { email })
  return data.message
}

/** @param {{ token: string, email: string, password: string, password_confirmation: string }} payload */
export async function resetPassword(payload) {
  const { data } = await api.post('/auth/reset-password', payload)
  return data.message
}

/** @param {{ name: string, email: string, phone: string }} payload */
export async function updateProfile(payload) {
  const { data } = await api.put('/profile', payload)
  return data.data
}

/** @param {{ current_password: string, password: string, password_confirmation: string }} payload */
export async function updatePassword(payload) {
  const { data } = await api.put('/profile/password', payload)
  return data.message
}
