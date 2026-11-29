import { createContext, useContext, useEffect, useRef } from 'react'

/**
 * The main action of the current page, shown as the floating action button
 * on phones (AppLayout). `null` outside the app area.
 *
 * @type {React.Context<null | { action: object | null, setAction: (action: object | null) => void }>}
 */
export const PageActionContext = createContext(null)

/** The page action provider's state, or null outside AppLayout. */
export function usePageActionSlot() {
  return useContext(PageActionContext)
}

/**
 * Register `action` ({ label, icon, to?, onClick? }) as the page's floating
 * action while the calling component is mounted.
 */
export function useRegisterPageAction(action) {
  const slot = useContext(PageActionContext)
  const latest = useRef(action)
  const setAction = slot?.setAction
  const label = action?.label
  const to = action?.to
  const icon = action?.icon

  useEffect(() => {
    latest.current = action
  })

  useEffect(() => {
    if (!setAction || !label) return undefined
    setAction({
      label,
      to,
      icon,
      onClick: (event) => latest.current?.onClick?.(event),
    })
    return () => setAction(null)
  }, [icon, label, setAction, to])
}
