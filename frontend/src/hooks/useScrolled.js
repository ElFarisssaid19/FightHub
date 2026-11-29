import { useSyncExternalStore } from 'react'

function subscribe(onChange) {
  window.addEventListener('scroll', onChange, { passive: true })
  return () => window.removeEventListener('scroll', onChange)
}

/**
 * Whether the page is scrolled past `threshold` px. Re-renders only when the
 * answer flips, not on every scroll event.
 *
 * @param {number} [threshold]
 */
export function useScrolled(threshold = 24) {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > threshold,
    () => false,
  )
}
