/**
 * localStorage and sessionStorage that never throw: a browser can block them, or be full. What
 * cannot be kept is then lost when the page reloads, and everything else works.
 */
function safely<T>(action: () => T): T | null {
  try {
    return action()
  } catch {
    return null
  }
}

function storage(get: () => Storage) {
  return {
    read: (key: string) => safely(() => get().getItem(key)),
    write: (key: string, value: string) => safely(() => get().setItem(key, value)) !== null,
    remove: (key: string) => void safely(() => get().removeItem(key)),
  }
}

/** Kept on the device, and shared by its tabs. */
export const deviceStorage = storage(() => window.localStorage)

/** Kept while the tab is open, through reloads. */
export const tabStorage = storage(() => window.sessionStorage)
