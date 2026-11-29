import * as m from 'motion/react-m'
import { AnimatePresence } from 'motion/react'
import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { useOutsideClick } from '../../hooks/useOutsideClick'
import { cn } from '../../lib/cn'
import { spring, useMotionPreset } from '../../lib/motion'
import { MENU_SURFACE } from './DropdownMenu'

function PopoverPanel({ id, label, align, onClose, panelRef, children }) {
  const { content } = useMotionPreset()
  useFocusTrap(panelRef, { active: true, onEscape: onClose })

  return (
    <m.div
      ref={panelRef}
      id={`${id}-panel`}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      layoutId={`${id}-glass`}
      transition={spring.morph}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.14 } }}
      style={{
        borderRadius: 16,
        transformOrigin: align === 'end' ? 'top right' : 'top left',
      }}
      className={cn(
        'absolute top-full z-40 mt-2 w-72 overflow-hidden outline-none',
        MENU_SURFACE,
        align === 'end' ? 'right-0' : 'left-0',
      )}
    >
      <m.div
        variants={content}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="flex flex-col gap-3 p-3"
      >
        {children(onClose)}
      </m.div>
    </m.div>
  )
}

/**
 * Small non-modal dialog anchored to its trigger (account menu, filters).
 * Focus moves inside and stays there; Escape, a click outside or the trigger
 * close it and focus returns to the trigger. Like DropdownMenu, the panel
 * grows out of the trigger through a shared `layoutId`.
 *
 * Use DropdownMenu for a plain list of actions (WAI-ARIA menu); use Popover
 * when the content mixes controls (a SegmentedControl, links, buttons).
 *
 * @param {{ trigger: (props: object) => React.ReactNode, label: string, align?: 'start' | 'end', className?: string, children: (close: () => void) => React.ReactNode }} props
 */
export function Popover({
  trigger,
  label,
  align = 'end',
  className,
  children,
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  // The morph source waits until the panel has fully left (exit is a plain
  // shrink back toward the trigger, not a shared-layout animation).
  const [exited, setExited] = useState(true)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const refs = useMemo(() => [triggerRef, panelRef], [])

  const close = useCallback(() => setOpen(false), [])
  useOutsideClick(refs, close, open)

  return (
    <div className={cn('relative', className)}>
      {!open && exited && (
        <m.span
          layoutId={`${id}-glass`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full opacity-0"
        />
      )}
      {trigger({
        ref: triggerRef,
        type: 'button',
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-controls': open ? `${id}-panel` : undefined,
        onClick: () => {
          if (!open) setExited(false)
          setOpen(!open)
        },
      })}
      <AnimatePresence onExitComplete={() => setExited(true)}>
        {open && (
          <PopoverPanel
            id={id}
            label={label}
            align={align}
            onClose={close}
            panelRef={panelRef}
          >
            {children}
          </PopoverPanel>
        )}
      </AnimatePresence>
    </div>
  )
}
