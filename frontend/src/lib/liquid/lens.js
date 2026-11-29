/*
 * Displacement map of a glass lens, for <feDisplacementMap> used inside
 * `backdrop-filter` (Chromium).
 *
 * The glass is a rounded rectangle whose edge is a convex bezel: flat in the
 * middle, curving down over `bezel` px at the rim (a squircle profile, close
 * to Apple's Liquid Glass). A ray seen through the bezel is refracted
 * (Snell's law, n = 1.5) and lands further inside the shape, so the edges
 * magnify and bend whatever is behind them, while the centre stays perfectly
 * clear (neutral map value, no displacement).
 *
 * Encoding (SVG spec): result(x) = source(x + scale * (C(x) - 0.5)). The map
 * stores the unit vector toward the inside of the shape times the refraction
 * strength, in R (x) and G (y). `scale` in the filter = the deepest offset, px.
 */

const REFRACTIVE_INDEX = 1.5
const MAX_DEVIATION =
  Math.PI / 2 - Math.asin(Math.sin(Math.PI / 2) / REFRACTIVE_INDEX)

/** Squircle bezel height at t (0 = outer rim, 1 = where the flat top starts). */
function bezelSlope(t) {
  const u = Math.min(Math.max(1 - t, 1e-4), 1)
  // h(t) = (1 - (1 - t)^4)^(1/4)  ->  h'(t) = (1 - t)^3 * (1 - (1 - t)^4)^(-3/4)
  return u ** 3 * Math.max(1 - u ** 4, 1e-6) ** -0.75
}

/** Refraction strength in [0, 1] at t through the bezel. */
export function refractionStrength(t) {
  if (t >= 1) return 0
  if (t <= 0) return 1
  const incidence = Math.atan(bezelSlope(t))
  const refracted = Math.asin(Math.sin(incidence) / REFRACTIVE_INDEX)
  return (incidence - refracted) / MAX_DEVIATION
}

/**
 * Signed distance to a rounded rectangle centred on the origin (negative
 * inside) and the outward normal of the closest edge.
 */
function roundedRect(px, py, halfW, halfH, radius) {
  const qx = Math.abs(px) - (halfW - radius)
  const qy = Math.abs(py) - (halfH - radius)
  const sx = px < 0 ? -1 : 1
  const sy = py < 0 ? -1 : 1

  if (qx > 0 && qy > 0) {
    const length = Math.hypot(qx, qy)
    return {
      distance: length - radius,
      nx: (qx / length) * sx,
      ny: (qy / length) * sy,
    }
  }
  if (qx > qy) return { distance: qx - radius, nx: sx, ny: 0 }
  return { distance: qy - radius, nx: 0, ny: sy }
}

/**
 * RGBA pixels of the displacement map.
 *
 * @param {{ width: number, height: number, radius: number, bezel: number, resolution?: number }} options
 *   width/height/radius/bezel in CSS px; resolution = map pixels per CSS px.
 * @returns {{ data: Uint8ClampedArray, width: number, height: number }}
 */
export function lensPixels({ width, height, radius, bezel, resolution = 1 }) {
  const w = Math.max(1, Math.round(width * resolution))
  const h = Math.max(1, Math.round(height * resolution))
  const halfW = width / 2
  const halfH = height / 2
  const r = Math.min(radius, halfW, halfH)
  const b = Math.max(1, Math.min(bezel, halfW, halfH))
  const data = new Uint8ClampedArray(w * h * 4)

  for (let y = 0; y < h; y += 1) {
    const py = ((y + 0.5) / h) * height - halfH
    for (let x = 0; x < w; x += 1) {
      const px = ((x + 0.5) / w) * width - halfW
      const { distance, nx, ny } = roundedRect(px, py, halfW, halfH, r)
      const inside = -distance
      const strength = inside < 0 ? 0 : refractionStrength(inside / b)
      const i = (y * w + x) * 4
      // Sample toward the inside of the shape: minus the outward normal.
      data[i] = 128 - nx * strength * 127
      data[i + 1] = 128 - ny * strength * 127
      data[i + 2] = 128
      data[i + 3] = 255
    }
  }

  return { data, width: w, height: h }
}

/** Map resolution: fine for small controls, capped for big surfaces. */
export function lensResolution(width, height) {
  return Math.min(1, 420 / Math.max(width, height, 1))
}

const cache = new Map()
const CACHE_SIZE = 32

/**
 * PNG data URL of the lens map (browser only, needs a 2D canvas). Cached by
 * shape, so identical controls share one map.
 *
 * @param {{ width: number, height: number, radius: number, bezel: number }} shape
 * @returns {string | null}
 */
export function lensDataUrl(shape) {
  const key = `${shape.width}x${shape.height}r${shape.radius}b${shape.bezel}`
  if (cache.has(key)) {
    const url = cache.get(key)
    cache.delete(key)
    cache.set(key, url)
    return url
  }

  const canvas = document.createElement('canvas')
  const context = canvas.getContext?.('2d')
  if (!context) return null

  const pixels = lensPixels({
    ...shape,
    resolution: lensResolution(shape.width, shape.height),
  })
  canvas.width = pixels.width
  canvas.height = pixels.height
  context.putImageData(
    new ImageData(pixels.data, pixels.width, pixels.height),
    0,
    0,
  )
  const url = canvas.toDataURL('image/png')

  cache.set(key, url)
  if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value)

  return url
}
