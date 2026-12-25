import { useEffect } from 'react'

/** Names the browser's tab after the page. */
export function useTabTitle(name: string) {
  useEffect(() => {
    document.title = `${name} · Homehood`
  }, [name])
}
