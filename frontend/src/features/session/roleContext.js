import { createContext } from 'react'

/**
 * TEMPORARY (Phase 1B): the current role, before real auth arrives in Phase 2.
 * Phase 2 replaces this with the authenticated user's role from the API.
 *
 * @type {React.Context<{ role: 'super_admin' | 'coach', setRole: (role: 'super_admin' | 'coach') => void }>}
 */
export const RoleContext = createContext({
  role: 'super_admin',
  setRole: () => {},
})
