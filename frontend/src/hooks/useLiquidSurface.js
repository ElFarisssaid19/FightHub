import {
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import {
  createElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { lensDataUrl } from '../lib/liquid/lens'
import { subscribePointer } from '../lib/liquid/pointer'
import { lensesEnabled } from '../lib/liquid/support'
import { liquid, spring } from '../lib/motion'

const DEFS_ID = 'fh-lens-defs'
const SVG_NS = 'http://www.w3.org/2000/svg'

/** The hidden <svg> that holds every lens filter (created on first use). */
function getLensDefs() {
  let svg = document.getElementById(DEFS_ID)
  if (!svg) {
    svg = document.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('id', DEFS_ID)
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('focusable', 'false')
    svg.setAttribute('width', '0')
    svg.setAttribute('height', '0')
    svg.style.cssText =
      'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
    document.body.append(svg)
  }
  return svg
}

const CHANNELS = {
  r: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0',
  g: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0',
  b: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0',
}
/* Chromatic aberration: each channel bends a little less than the previous. */
const DISPERSION = { r: 1, g: 0.95, b: 0.9 }

/**
 * SVG filter of one lens: the displacement map bends the backdrop three
 * times (red, green, blue at slightly different depths), then recombines the
 * channels. The centre of the map is neutral, so only the edges move.
 */
function LensFilter({ id, url, width, height, depth }) {
  const h = createElement
  const channel = (key) => [
    h('feDisplacementMap', {
      key: `d${key}`,
      in: 'SourceGraphic',
      in2: 'map',
      scale: depth * DISPERSION[key],
      xChannelSelector: 'R',
      yChannelSelector: 'G',
      result: `d${key}`,
    }),
    h('feColorMatrix', {
      key: `c${key}`,
      in: `d${key}`,
      type: 'matrix',
      values: CHANNELS[key],
      result: key,
    }),
  ]

  return h(
    'filter',
    {
      id,
      x: 0,
      y: 0,
      width,
      height,
      filterUnits: 'userSpaceOnUse',
      primitiveUnits: 'userSpaceOnUse',
      colorInterpolationFilters: 'sRGB',
    },
    h('feImage', {
      href: url,
      x: 0,
      y: 0,
      width,
      height,
      preserveAspectRatio: 'none',
      result: 'map',
    }),
    ...channel('r'),
    ...channel('g'),
    ...channel('b'),
    h('feComposite', {
      in: 'r',
      in2: 'g',
      operator: 'arithmetic',
      k2: 1,
      k3: 1,
      result: 'rg',
    }),
    h('feComposite', {
      in: 'rg',
      in2: 'b',
      operator: 'arithmetic',
      k2: 1,
      k3: 1,
    }),
  )
}

function assignRef(ref, value) {
  if (typeof ref === 'function') ref(value)
  else if (ref) ref.current = value
}

const PRESS_KEYS = new Set(['Enter', ' '])

/**
 * Everything that makes a surface liquid, for any element:
 *
 * - lens: a per-element SVG displacement map (refraction + chromatic
 *   aberration at the edges), only where the browser renders it (Chromium,
 *   transparency allowed). Exposed to CSS as `--glass-lens`.
 * - stretch: the surface leans and grows a few px toward a nearby pointer
 *   (springs, no React re-render).
 * - squash: wider and shorter on press, jelly rebound on release (pointer,
 *   Enter and Space).
 * - specular: `--glass-x/y`, `--glass-angle`, `--glass-near` follow the
 *   pointer for the rim highlight (see `glass-rim` in index.css).
 *
 * Reduced motion turns off stretch, squash and the moving light.
 *
 * @param {{
 *   shape?: 'pill' | number,
 *   bezel?: number,
 *   depth?: number,
 *   refract?: boolean,
 *   elastic?: boolean,
 *   pressable?: boolean,
 *   specular?: boolean,
 *   ref?: React.Ref<HTMLElement>,
 * }} options
 */
export function useLiquidSurface({
  shape = 'pill',
  bezel,
  depth,
  refract = true,
  elastic = true,
  pressable = false,
  specular = true,
  ref: externalRef,
} = {}) {
  const reduced = Boolean(useReducedMotion())
  const nodeRef = useRef(null)
  const filterId = `fh-lens${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [lens, setLens] = useState(null)

  const stretchX = useMotionValue(1)
  const stretchY = useMotionValue(1)
  const leanX = useMotionValue(0)
  const leanY = useMotionValue(0)
  const pressX = useMotionValue(1)
  const pressY = useMotionValue(1)
  const springStretchX = useSpring(stretchX, spring.stretch)
  const springStretchY = useSpring(stretchY, spring.stretch)
  const x = useSpring(leanX, spring.stretch)
  const y = useSpring(leanY, spring.stretch)
  const springPressX = useSpring(pressX, spring.squash)
  const springPressY = useSpring(pressY, spring.squash)
  const scaleX = useTransform(() => springStretchX.get() * springPressX.get())
  const scaleY = useTransform(() => springStretchY.get() * springPressY.get())

  const ref = useCallback(
    (node) => {
      nodeRef.current = node
      assignRef(externalRef, node)
    },
    [externalRef],
  )

  /* Pointer: stretch, lean and the specular light. */
  useEffect(() => {
    if (reduced || (!elastic && !specular)) return undefined
    let active = false

    function reset(node) {
      active = false
      stretchX.set(1)
      stretchY.set(1)
      leanX.set(0)
      leanY.set(0)
      node?.style.setProperty('--glass-near', '0')
    }

    const unsubscribe = subscribePointer((pointer) => {
      const node = nodeRef.current
      if (!node) return undefined
      if (!pointer) return active ? () => reset(node) : undefined

      // Read phase: layout only.
      const width = node.offsetWidth
      const height = node.offsetHeight
      const rect = node.getBoundingClientRect()
      const dx = pointer.x - (rect.left + rect.width / 2)
      const dy = pointer.y - (rect.top + rect.height / 2)
      const edge = Math.hypot(
        Math.max(0, Math.abs(dx) - width / 2),
        Math.max(0, Math.abs(dy) - height / 2),
      )
      const near = edge >= liquid.reach ? 0 : 1 - edge / liquid.reach
      if (near === 0) return active ? () => reset(node) : undefined

      // Write phase, run after every surface has measured.
      return () => {
        active = true
        const distance = Math.hypot(dx, dy) || 1
        const nx = dx / distance
        const ny = dy / distance

        if (specular) {
          const angle = (Math.atan2(-dx, dy) * 180) / Math.PI
          node.style.setProperty('--glass-near', near.toFixed(3))
          node.style.setProperty('--glass-angle', `${angle.toFixed(1)}deg`)
          node.style.setProperty(
            '--glass-x',
            `${Math.round(pointer.x - rect.left)}px`,
          )
          node.style.setProperty(
            '--glass-y',
            `${Math.round(pointer.y - rect.top)}px`,
          )
        }

        if (elastic) {
          // Zero pull at the centre, full pull at (and beyond) the edge.
          const reach = Math.min(distance / Math.max(width / 2, height / 2), 1)
          const pull = near * reach
          const growX = (Math.abs(nx) * pull * liquid.stretch) / width
          const growY =
            (Math.abs(ny) * pull * Math.min(liquid.stretch, height * 0.08)) /
            height
          stretchX.set(1 + growX - growY * 0.3)
          stretchY.set(1 + growY - growX * 0.3)
          leanX.set(nx * pull * liquid.lean)
          leanY.set(ny * pull * liquid.lean)
        }
      }
    })

    return () => {
      unsubscribe()
      reset(nodeRef.current)
    }
  }, [elastic, leanX, leanY, reduced, specular, stretchX, stretchY])

  /* Lens: build the displacement map for the element's current size. */
  useEffect(() => {
    const node = nodeRef.current
    if (!refract || !node || !lensesEnabled()) return undefined
    if (typeof ResizeObserver === 'undefined') return undefined

    let timer = 0
    let frame = 0

    function build() {
      const width = Math.round(node.offsetWidth / 2) * 2
      const height = Math.round(node.offsetHeight / 2) * 2
      if (width < 8 || height < 8) return

      const radius =
        shape === 'pill'
          ? Math.min(width, height) / 2
          : Math.min(shape, width / 2, height / 2)
      const edge = bezel ?? Math.min(Math.round(height * 0.34), 24)
      const url = lensDataUrl({ width, height, radius, bezel: edge })
      if (!url) return

      const lensDepth = depth ?? Math.round(edge * 1.25)
      setLens((current) =>
        current?.url === url && current.depth === lensDepth
          ? current
          : { url, width, height, depth: lensDepth, defs: getLensDefs() },
      )
    }

    frame = requestAnimationFrame(build)
    // Layout animations scale with transforms (no resize): only real size
    // changes rebuild the map, after they settle.
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(build)
      }, 90)
    })
    observer.observe(node)

    return () => {
      observer.disconnect()
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [bezel, depth, refract, shape])

  const press = useCallback(() => {
    pressX.set(liquid.squash.x)
    pressY.set(liquid.squash.y)
  }, [pressX, pressY])
  const release = useCallback(() => {
    pressX.set(1)
    pressY.set(1)
  }, [pressX, pressY])

  const handlers =
    pressable && !reduced
      ? {
          onPointerDown: press,
          onPointerUp: release,
          onPointerCancel: release,
          onPointerLeave: release,
          onKeyDown: (event) => {
            if (PRESS_KEYS.has(event.key) && !event.repeat) press()
          },
          onKeyUp: (event) => {
            if (PRESS_KEYS.has(event.key)) release()
          },
          onBlur: release,
        }
      : {}

  const moving = !reduced && (elastic || pressable)
  const style = {
    ...(moving ? { scaleX, scaleY, x, y } : null),
    ...(lens ? { '--glass-lens': `url(#${filterId})` } : null),
  }

  const lensNode = lens
    ? createPortal(
        createElement(LensFilter, {
          id: filterId,
          url: lens.url,
          width: lens.width,
          height: lens.height,
          depth: lens.depth,
        }),
        lens.defs,
      )
    : null

  return { ref, style, handlers, lens: lensNode }
}

/** Compose the surface handlers with the component's own handlers. */
export function mergeHandlers(surfaceHandlers, props) {
  const merged = { ...props }
  for (const [name, handler] of Object.entries(surfaceHandlers)) {
    const own = props[name]
    merged[name] = own
      ? (event) => {
          own(event)
          handler(event)
        }
      : handler
  }
  return merged
}
