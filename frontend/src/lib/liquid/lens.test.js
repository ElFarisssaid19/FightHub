import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { lensPixels, lensResolution, refractionStrength } from './lens'
import { enableLiquid } from './support'

function pixel(map, x, y) {
  const i = (y * map.width + x) * 4
  return { r: map.data[i], g: map.data[i + 1] }
}

describe('refractionStrength', () => {
  it('va de 1 sur le bord à 0 là où le verre devient plat', () => {
    expect(refractionStrength(0)).toBe(1)
    expect(refractionStrength(1)).toBe(0)
    let previous = 1
    for (let t = 0.05; t < 1; t += 0.05) {
      const value = refractionStrength(t)
      expect(value).toBeLessThanOrEqual(previous)
      expect(value).toBeGreaterThanOrEqual(0)
      previous = value
    }
  })
})

describe('lensPixels', () => {
  const map = lensPixels({ width: 200, height: 60, radius: 30, bezel: 18 })

  it('laisse le centre parfaitement net (aucun déplacement)', () => {
    expect(pixel(map, 100, 30)).toEqual({ r: 128, g: 128 })
  })

  it('tire le fond vers l’intérieur sur chaque bord', () => {
    expect(pixel(map, 100, 0).g).toBeGreaterThan(200) // top edge: sample below
    expect(pixel(map, 100, 59).g).toBeLessThan(56) // bottom edge: sample above
    expect(pixel(map, 30, 30).r).toBe(128) // inside, away from the side
    const left = lensPixels({ width: 200, height: 200, radius: 20, bezel: 18 })
    expect(pixel(left, 0, 100).r).toBeGreaterThan(200) // left edge: sample right
    expect(pixel(left, 199, 100).r).toBeLessThan(56) // right edge: sample left
  })

  it('est symétrique', () => {
    const a = pixel(map, 10, 12)
    const b = pixel(map, 189, 47)
    expect(a.r + b.r).toBeCloseTo(256, -1)
    expect(a.g + b.g).toBeCloseTo(256, -1)
  })

  it('réduit la résolution des grandes surfaces', () => {
    expect(lensResolution(120, 44)).toBe(1)
    expect(lensResolution(1200, 400)).toBeCloseTo(0.35)
    const small = lensPixels({
      width: 1200,
      height: 400,
      radius: 36,
      bezel: 28,
      resolution: 0.35,
    })
    expect(small.width).toBe(420)
    expect(small.height).toBe(140)
  })
})

describe('enableLiquid', () => {
  let originalCSS
  beforeEach(() => {
    originalCSS = globalThis.CSS
  })
  afterEach(() => {
    globalThis.CSS = originalCSS
  })

  function fakeDocument() {
    const classes = new Set()
    return {
      documentElement: { classList: { add: (name) => classes.add(name) } },
      classes,
    }
  }

  it('active la lentille dans Chromium', () => {
    const doc = fakeDocument()
    const nav = { userAgentData: { brands: [{ brand: 'Chromium' }] } }
    globalThis.CSS = { supports: () => true }

    expect(enableLiquid(doc, nav)).toBe(true)
    expect(doc.classes.has('fh-liquid')).toBe(true)
  })

  it('garde le repli dépoli ailleurs (Firefox, Safari)', () => {
    const doc = fakeDocument()
    globalThis.CSS = { supports: () => true }

    expect(enableLiquid(doc, {})).toBe(false)
    expect(doc.classes.size).toBe(0)
  })
})
