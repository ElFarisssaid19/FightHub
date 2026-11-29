import {
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { drop, spring } from '../lib/motion'

/** Find the item marked `data-drop-key="<key>"` among the container's descendants. */
function findItem(container, key) {
  if (!container || key == null) return null
  for (const element of container.querySelectorAll('[data-drop-key]')) {
    if (element.dataset.dropKey === String(key)) return element
  }
  return null
}

/**
 * The glass drop: a selection indicator that slides to the active item,
 * stretches along its path while it travels (the faster, the longer and
 * thinner) and settles with a spring.
 *
 * Mark each item with `data-drop-key`, put the container ref on their common
 * positioned parent, render <GlassDrop style={style} /> inside it.
 * Reduced motion: the drop jumps to its place.
 *
 * @param {string | number | null | undefined} activeKey
 * @returns {{ containerRef: React.RefObject<HTMLElement>, style: object, visible: boolean }}
 */
export function useGlassDrop(activeKey) {
  const reduced = Boolean(useReducedMotion())
  const containerRef = useRef(null)
  const placed = useRef(false)

  const left = useMotionValue(0)
  const top = useMotionValue(0)
  const width = useMotionValue(0)
  const height = useMotionValue(0)
  const opacity = useMotionValue(0)
  const x = useSpring(left, spring.drop)
  const y = useSpring(top, spring.drop)
  const w = useSpring(width, spring.drop)
  const h = useSpring(height, spring.drop)

  const speedX = useVelocity(x)
  const speedY = useVelocity(y)
  const speed = useTransform(() =>
    Math.min(Math.hypot(speedX.get(), speedY.get()) / drop.speedForMax, 1),
  )
  const horizontal = useTransform(
    () => Math.abs(speedX.get()) >= Math.abs(speedY.get()),
  )
  const scaleX = useTransform(() =>
    horizontal.get()
      ? 1 + speed.get() * drop.elongate
      : 1 - speed.get() * drop.thin,
  )
  const scaleY = useTransform(() =>
    horizontal.get()
      ? 1 - speed.get() * drop.thin
      : 1 + speed.get() * drop.elongate,
  )

  useLayoutEffect(() => {
    const item = findItem(containerRef.current, activeKey)
    if (!item) {
      opacity.set(0)
      placed.current = false
      return
    }

    const targets = [
      [left, x, item.offsetLeft],
      [top, y, item.offsetTop],
      [width, w, item.offsetWidth],
      [height, h, item.offsetHeight],
    ]
    const jump = !placed.current || reduced
    for (const [source, value, target] of targets) {
      source.set(target)
      if (jump) value.jump(target)
    }
    opacity.set(1)
    placed.current = true
  })

  // Re-measure without animating when the container changes size.
  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return undefined

    const observer = new ResizeObserver(() => {
      const item = findItem(container, activeKey)
      if (!item) return
      for (const [source, value, target] of [
        [left, x, item.offsetLeft],
        [top, y, item.offsetTop],
        [width, w, item.offsetWidth],
        [height, h, item.offsetHeight],
      ]) {
        source.set(target)
        value.jump(target)
      }
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [activeKey, h, height, left, top, w, width, x, y])

  return {
    containerRef,
    style: reduced
      ? { x, y, width: w, height: h, opacity }
      : { x, y, width: w, height: h, opacity, scaleX, scaleY },
  }
}
