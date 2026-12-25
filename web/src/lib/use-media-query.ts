import { useSyncExternalStore } from 'react'

/** Whether the window matches a CSS media query, now and as it changes. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (listener) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', listener)
      return () => media.removeEventListener('change', listener)
    },
    () => window.matchMedia(query).matches,
  )
}

/** Whether there is room for the sidebar. The same width as `lg:` in the styles. */
export const useHasSidebar = () => useMediaQuery('(min-width: 1024px)')
