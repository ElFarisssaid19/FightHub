import { useContext } from 'react'
import { RoleContext } from './roleContext'

/** TEMPORARY (Phase 1B): `{ role, setRole }`. */
export function useRole() {
  return useContext(RoleContext)
}
