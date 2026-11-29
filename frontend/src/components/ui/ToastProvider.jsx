import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import * as m from 'motion/react-m'
import { AnimatePresence } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useMotionPreset } from '../../lib/motion'
import { ToastContext } from './toastContext'

const TONES = {
  success: { icon: CircleCheck, color: 'text-success' },
  danger: { icon: CircleAlert, color: 'text-danger' },
  warning: { icon: TriangleAlert, color: 'text-warning' },
  info: { icon: Info, color: 'text-info' },
}

const DEFAULT_DURATION = 5000

function ToastItem({ toast, onDismiss }) {
  const { toast: variants } = useMotionPreset()
  const [paused, setPaused] = useState(false)
  const remaining = useRef(toast.duration)
  const startedAt = useRef(0)
  const { icon: Icon, color } = TONES[toast.tone] ?? TONES.info

  useEffect(() => {
    if (!toast.duration || paused) return undefined

    startedAt.current = Date.now()
    const timer = setTimeout(() => onDismiss(toast.id), remaining.current)

    return () => {
      clearTimeout(timer)
      remaining.current -= Date.now() - startedAt.current
    }
  }, [onDismiss, paused, toast.duration, toast.id])

  return (
    <m.li
      layout
      variants={variants}
      initial="hidden"
      animate="visible"
      exit="exit"
      role={toast.tone === 'danger' ? 'alert' : 'status'}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="glass-frost pointer-events-auto flex w-full items-start gap-3 rounded-slab! p-4"
    >
      <Icon
        aria-hidden="true"
        className={cn('mt-0.5 size-5 shrink-0', color)}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-medium text-chalk">{toast.title}</p>
        {toast.description && (
          <p className="text-sm text-chalk-muted">{toast.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="-m-1 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-chalk-muted hover:bg-chalk/10 hover:text-chalk"
      >
        <X aria-hidden="true" className="size-4" />
        <span className="sr-only">Fermer la notification</span>
      </button>
    </m.li>
  )
}

let counter = 0

/** Holds the toast queue and renders the live region. Wrap the app once. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const toast = useCallback((input) => {
    counter += 1
    const id = `toast-${counter}`
    setToasts((current) => [
      ...current.slice(-3),
      { tone: 'info', duration: DEFAULT_DURATION, ...input, id },
    ])
    return id
  }, [])

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext value={value}>
      {children}
      <section
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-60 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
      >
        <ol className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {toasts.map((item) => (
              <ToastItem key={item.id} toast={item} onDismiss={dismiss} />
            ))}
          </AnimatePresence>
        </ol>
      </section>
    </ToastContext>
  )
}
