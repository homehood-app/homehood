import { beforeEach, describe, expect, it } from 'vitest'
// What index.html runs before the page is painted.
import script from '../../public/theme.js?raw'
import { chooseTheme, followTheme, THEME_KEY } from './theme'

const load = () => new Function(script)()
const applied = () => document.documentElement.dataset.theme

describe('The theme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it.each(['light', 'dark'] as const)('is there from the start after choosing %s', (theme) => {
    chooseTheme(theme)
    delete document.documentElement.dataset.theme

    load()

    expect(applied()).toBe(theme)
  })

  it('follows the device without a choice, or with one that makes no sense', () => {
    load()
    expect(applied()).toBeUndefined()

    localStorage.setItem(THEME_KEY, 'purple')
    load()
    expect(applied()).toBeUndefined()
  })

  it('changes in the other tabs too', () => {
    const stop = followTheme()
    localStorage.setItem(THEME_KEY, 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY }))
    expect(applied()).toBe('dark')
    stop()
  })
})
