/*
 * One shared pointer source for every liquid surface: a single passive
 * pointermove listener, throttled to one notification per frame. Only a
 * mouse or a pen drives the light and the stretch (a finger has no hover).
 * Scrolling re-notifies, because surfaces move under a still pointer.
 *
 * Subscribers read layout (getBoundingClientRect) when notified and return
 * their writes as a function: every read happens before any write, so many
 * surfaces never force a layout one after the other.
 */

const subscribers = new Set()
let position = null
let frame = 0

function flush() {
  frame = 0
  const writes = []
  for (const measure of subscribers) {
    const write = measure(position)
    if (write) writes.push(write)
  }
  for (const write of writes) write()
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(flush)
}

function onPointerMove(event) {
  if (event.pointerType === 'touch') return
  position = { x: event.clientX, y: event.clientY }
  schedule()
}

function onPointerOut(event) {
  if (event.relatedTarget) return
  position = null
  schedule()
}

/**
 * @param {(position: { x: number, y: number } | null) => (void | (() => void))} notify
 *   reads layout, returns the writes to apply
 * @returns {() => void} unsubscribe
 */
export function subscribePointer(notify) {
  if (subscribers.size === 0) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', schedule, { passive: true })
    document.addEventListener('pointerout', onPointerOut)
  }
  subscribers.add(notify)

  return () => {
    subscribers.delete(notify)
    if (subscribers.size === 0) {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', schedule)
      document.removeEventListener('pointerout', onPointerOut)
      cancelAnimationFrame(frame)
      frame = 0
    }
  }
}
