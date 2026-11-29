import { useMemo, useState } from 'react'
import { RoleContext } from './roleContext'

const STORAGE_KEY = 'fighthub.devRole'
const ROLES = ['super_admin', 'coach']

function readStoredRole() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return ROLES.includes(stored) ? stored : null
  } catch {
    return null
  }
}

/**
 * TEMPORARY (Phase 1B): holds the role used by the placeholder navigation.
 * In development the choice is remembered in localStorage.
 */
export function RoleProvider({ initialRole, children }) {
  const [role, setRoleState] = useState(
    () =>
      initialRole ??
      (import.meta.env.DEV ? readStoredRole() : null) ??
      'super_admin',
  )

  const value = useMemo(
    () => ({
      role,
      setRole: (next) => {
        setRoleState(next)
        try {
          window.localStorage.setItem(STORAGE_KEY, next)
        } catch {
          // Storage unavailable (private mode): the choice lasts for the session.
        }
      },
    }),
    [role],
  )

  return <RoleContext value={value}>{children}</RoleContext>
}
