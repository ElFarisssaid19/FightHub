import { useSyncExternalStore } from 'react'

/**
 * Subscribe to a CSS media query.
 *
 * @param {string} query e.g. '(min-width: 64rem)'
 */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
