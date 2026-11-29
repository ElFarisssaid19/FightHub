/**
 * The lens (an SVG filter inside `backdrop-filter`) only renders in Chromium.
 * Safari parses the syntax but then drops the whole backdrop-filter, and
 * Firefox ignores url() there, so detection is by engine, not by CSS.supports.
 *
 * Adds `.fh-liquid` on <html> when supported. Without it, `glass-liquid`
 * falls back to the clear-frosted recipe (same layout, same contrast).
 */
export function enableLiquid(doc = document, nav = navigator) {
  const brands = nav.userAgentData?.brands ?? []
  const isChromium = brands.some(({ brand }) => brand === 'Chromium')
  const supportsBackdrop =
    typeof CSS !== 'undefined' && CSS.supports?.('backdrop-filter', 'blur(1px)')

  if (isChromium && supportsBackdrop) {
    doc.documentElement.classList.add('fh-liquid')
    return true
  }

  return false
}

/** Whether lenses should be generated right now. */
export function lensesEnabled() {
  if (typeof document === 'undefined') return false
  if (!document.documentElement.classList.contains('fh-liquid')) return false
  return !window.matchMedia?.('(prefers-reduced-transparency: reduce)').matches
}
