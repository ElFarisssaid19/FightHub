import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { setReducedMotion } from './matchMedia'

// jsdom has no IntersectionObserver: report every element as visible at once,
// so in-view animations (charts, count-ups) start immediately.
class IntersectionObserverMock {
  constructor(callback) {
    this.callback = callback
  }
  observe(target) {
    this.callback(
      [{ isIntersecting: true, intersectionRatio: 1, target }],
      this,
    )
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
globalThis.IntersectionObserver = IntersectionObserverMock

beforeEach(() => {
  setReducedMotion(false)
})

// Vitest globals are disabled, so Testing Library cannot register its
// automatic cleanup: unmount rendered trees after each test ourselves.
afterEach(() => {
  cleanup()
  window.localStorage.clear()
})
