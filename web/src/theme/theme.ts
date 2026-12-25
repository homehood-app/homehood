import { useSyncExternalStore } from 'react'
import { deviceStorage } from '@/lib/storage'

/** `device` follows the device, and is what applies until the person chooses. */
export const THEMES = ['device', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

/** public/theme.js reads the same key, before the page is painted. */
export const THEME_KEY = 'homehood.theme'

const listeners = new Set<() => void>()

function currentTheme(): Theme {
  const theme = document.documentElement.dataset.theme
  return theme === 'light' || theme === 'dark' ? theme : 'device'
}

function applyTheme(theme: string | null) {
  // The CSS does the rest: see src/index.css.
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme
  else delete document.documentElement.dataset.theme
  listeners.forEach((listener) => listener())
}

export function chooseTheme(theme: Theme) {
  if (theme === 'device') deviceStorage.remove(THEME_KEY)
  else deviceStorage.write(THEME_KEY, theme)
  applyTheme(theme)
}

/** Follows the choice made in another tab. */
export function followTheme() {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY || event.key === null) applyTheme(deviceStorage.read(THEME_KEY))
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme)
}
