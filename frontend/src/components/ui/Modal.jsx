import { X } from 'lucide-react'
import * as m from 'motion/react-m'
import { AnimatePresence } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { cn } from '../../lib/cn'
import { useMotionPreset } from '../../lib/motion'
import { Button } from './Button'

const SIZES = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' }

/** Make the app behind the dialog inert and stop it from scrolling. */
function useModalEnvironment(open) {
  useEffect(() => {
    if (!open) return undefined

    const root = document.getElementById('root')
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (root) root.inert = true

    return () => {
      document.body.style.overflow = previousOverflow
      if (root) root.inert = false
    }
  }, [open])
}

function DialogPanel({
  onClose,
  title,
  description,
  children,
  footer,
  size,
  initialFocus,
  role,
}) {
  const { overlay, dialog } = useMotionPreset()
  const panelRef = useRef(null)
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = description ? `${id}-description` : undefined

  // The element that opened the dialog (still focused at mount): the panel
  // grows out of it.
  const [origin] = useState(() =>
    document.activeElement instanceof HTMLElement &&
    document.activeElement !== document.body
      ? document.activeElement.getBoundingClientRect()
      : null,
  )

  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!panel || !origin) return
    // offset* ignore the running scale transform.
    const x = origin.left + origin.width / 2 - panel.offsetLeft
    const y = origin.top + origin.height / 2 - panel.offsetTop
    panel.style.transformOrigin = `${Math.round(x)}px ${Math.round(y)}px`
  }, [origin])

  useFocusTrap(panelRef, { active: true, onEscape: onClose, initialFocus })

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
      {/* offsetLeft/Top of the panel are relative to this fixed box = the viewport. */}
      <m.div
        aria-hidden="true"
        variants={overlay}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={onClose}
        className="absolute inset-0 bg-scrim reduce-transparency:bg-night/90"
      />
      <m.div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        variants={dialog}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={cn(
          'glass-frost relative flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden outline-none',
          SIZES[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h2 id={titleId} className="text-lg text-chalk">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-sm text-chalk-muted">
                {description}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={X}
            iconOnly
            label="Fermer"
            onClick={onClose}
            className="-mt-1 -mr-2"
          />
        </div>
        {children && (
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-2">
            {children}
          </div>
        )}
        {footer && (
          <div className="flex flex-col-reverse gap-2 px-6 pt-4 pb-6 sm:flex-row sm:justify-end">
            {footer}
          </div>
        )}
        {!footer && <div className="h-6" />}
      </m.div>
    </div>
  )
}

/**
 * Accessible dialog: focus moves inside and stays there (Tab cycles), Escape
 * and the overlay close it, focus returns to the trigger, the page behind is
 * inert.
 *
 * @param {{ open: boolean, onClose: () => void, title: string, description?: string, children?: React.ReactNode, footer?: React.ReactNode, size?: 'sm' | 'md' | 'lg', initialFocus?: React.RefObject<HTMLElement>, role?: 'dialog' | 'alertdialog' }} props
 */
export function Modal({
  open,
  onClose,
  size = 'md',
  role = 'dialog',
  ...props
}) {
  useModalEnvironment(open)

  return createPortal(
    <AnimatePresence>
      {open && (
        <DialogPanel
          key="dialog"
          onClose={onClose}
          size={size}
          role={role}
          {...props}
        />
      )}
    </AnimatePresence>,
    document.body,
  )
}
