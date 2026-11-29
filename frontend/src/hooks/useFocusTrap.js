import { useEffect, useEffectEvent } from 'react'

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',')

export function getFocusable(container) {
  if (!container) return []

  return [...container.querySelectorAll(FOCUSABLE)].filter(
    (element) => !element.closest('[inert]') && !element.hidden,
  )
}

/**
 * Keep keyboard focus inside `ref` while `active`, close on Escape, and give
 * focus back to the previously focused element when it deactivates.
 *
 * @param {React.RefObject<HTMLElement>} ref
 * @param {{ active: boolean, onEscape?: () => void, initialFocus?: React.RefObject<HTMLElement> }} options
 */
export function useFocusTrap(ref, { active, onEscape, initialFocus }) {
  const handleEscape = useEffectEvent(() => onEscape?.())

  useEffect(() => {
    if (!active) return undefined

    const container = ref.current
    const previouslyFocused = document.activeElement

    const first = initialFocus?.current ?? getFocusable(container)[0]
    ;(first ?? container)?.focus({ preventScroll: true })

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        handleEscape()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = getFocusable(container)
      if (focusable.length === 0) {
        event.preventDefault()
        container?.focus()
        return
      }

      const firstElement = focusable[0]
      const lastElement = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      } else if (!container.contains(document.activeElement)) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)

    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus({ preventScroll: true })
      }
    }
  }, [active, initialFocus, ref])
}
