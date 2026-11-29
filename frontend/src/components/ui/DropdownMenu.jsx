import * as m from 'motion/react-m'
import { AnimatePresence } from 'motion/react'
import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useOutsideClick } from '../../hooks/useOutsideClick'
import { cn } from '../../lib/cn'
import { spring, useMotionPreset } from '../../lib/motion'

/**
 * @typedef {object} MenuItem
 * @property {string} label
 * @property {React.ComponentType<any>} [icon]
 * @property {() => void} [onSelect]
 * @property {string} [to] navigate on select
 * @property {'danger'} [tone]
 * @property {boolean} [separator] draw a line above this item
 */

/** Menus are more opaque than slabs: they can open over any part of the photo. */
export const MENU_SURFACE = 'glass-frost [--frost-tint:rgb(12_13_19/0.84)]'

/**
 * Menu button (WAI-ARIA menu pattern): Enter, Space or ArrowDown opens and
 * focuses the first item; arrows, Home and End move; Escape closes and returns
 * focus to the trigger; Tab closes.
 *
 * The menu grows out of its trigger: an invisible layer sitting on the
 * trigger shares its `layoutId` with the menu surface (shared layout
 * animation), so the glass morphs from the trigger's box to the menu's.
 *
 * `trigger` renders the button: `(props) => <button {...props}>...</button>`.
 *
 * @param {{ trigger: (props: object) => React.ReactNode, items: MenuItem[], label: string, align?: 'start' | 'end', className?: string }} props
 */
export function DropdownMenu({
  trigger,
  items,
  label,
  align = 'end',
  className,
}) {
  const { content } = useMotionPreset()
  const navigate = useNavigate()
  const id = useId()
  const [open, setOpen] = useState(false)
  // The morph source waits until the panel has fully left (exit is a plain
  // shrink back toward the trigger, not a shared-layout animation).
  const [exited, setExited] = useState(true)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const itemRefs = useRef([])
  const refs = useMemo(() => [triggerRef, menuRef], [])

  const close = useCallback((returnFocus = true) => {
    setOpen(false)
    if (returnFocus) triggerRef.current?.focus()
  }, [])

  const closeQuietly = useCallback(() => close(false), [close])
  useOutsideClick(refs, closeQuietly, open)

  function focusItem(index) {
    const count = items.length
    itemRefs.current[(index + count) % count]?.focus()
  }

  function show() {
    setExited(false)
    setOpen(true)
  }

  function openAndFocus(index) {
    show()
    requestAnimationFrame(() => focusItem(index))
  }

  function onTriggerKeyDown(event) {
    if (['ArrowDown', 'Enter', ' '].includes(event.key)) {
      event.preventDefault()
      openAndFocus(0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      openAndFocus(items.length - 1)
    }
  }

  function onMenuKeyDown(event) {
    const current = itemRefs.current.indexOf(document.activeElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusItem(current + 1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusItem(current - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusItem(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusItem(items.length - 1)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'Tab') {
      close(false)
    }
  }

  function select(item) {
    close()
    if (item.to) navigate(item.to)
    item.onSelect?.()
  }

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
        id: `${id}-trigger`,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': open ? `${id}-menu` : undefined,
        onClick: () => (open ? close() : show()),
        onKeyDown: onTriggerKeyDown,
      })}
      <AnimatePresence onExitComplete={() => setExited(true)}>
        {open && (
          <m.div
            ref={menuRef}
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
              'absolute top-full z-40 mt-2 min-w-56 overflow-hidden',
              MENU_SURFACE,
              align === 'end' ? 'right-0' : 'left-0',
            )}
          >
            <m.ul
              id={`${id}-menu`}
              role="menu"
              aria-label={label}
              variants={content}
              initial="hidden"
              animate="visible"
              exit="exit"
              onKeyDown={onMenuKeyDown}
              className="flex flex-col p-1.5"
            >
              {items.map((item, index) => {
                const Icon = item.icon
                return (
                  <li
                    key={item.label}
                    role="none"
                    className={cn(
                      item.separator &&
                        'mt-1.5 border-t border-hairline pt-1.5',
                    )}
                  >
                    <button
                      ref={(element) => {
                        itemRefs.current[index] = element
                      }}
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onClick={() => select(item)}
                      className={cn(
                        'flex h-10 w-full cursor-pointer items-center gap-3 rounded-sm px-3 text-left text-sm outline-offset-0',
                        'transition-colors duration-(--duration-fast) hover:bg-chalk/10 focus-visible:bg-chalk/10',
                        item.tone === 'danger'
                          ? 'text-danger-text'
                          : 'text-chalk',
                      )}
                    >
                      {Icon && (
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            'size-4',
                            item.tone === 'danger' ? '' : 'text-chalk-muted',
                          )}
                        />
                      )}
                      {item.label}
                    </button>
                  </li>
                )
              })}
            </m.ul>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
