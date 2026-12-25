import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// jsdom does not scroll, and the router does.
window.scrollTo = vi.fn()

// jsdom has no layout. This is a computer: every media query about width is met.
window.matchMedia = (query) =>
  Object.assign(new EventTarget(), {
    matches: query.includes('min-width'),
    media: query,
  }) as unknown as MediaQueryList

afterEach(() => {
  cleanup()
})
