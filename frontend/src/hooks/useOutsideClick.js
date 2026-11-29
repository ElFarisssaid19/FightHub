import { useEffect } from 'react'

/**
 * Call `onOutside` on a pointer press outside every element in `refs`.
 *
 * @param {React.RefObject<HTMLElement>[]} refs
 * @param {() => void} onOutside
 * @param {boolean} active
 */
export function useOutsideClick(refs, onOutside, active) {
  useEffect(() => {
    if (!active) return undefined

    function onPointerDown(event) {
      const inside = refs.some((ref) => ref.current?.contains(event.target))
      if (!inside) onOutside()
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [active, onOutside, refs])
}
