/**
 * window.matchMedia mock (jsdom has none). Only prefers-reduced-motion is
 * configurable; every other query reports no match.
 */
let reducedMotion = false

export function setReducedMotion(value) {
  reducedMotion = value

  window.matchMedia = (query) => ({
    matches: query.includes('prefers-reduced-motion') ? reducedMotion : false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })
}
