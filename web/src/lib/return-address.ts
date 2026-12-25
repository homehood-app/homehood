/**
 * Gives back an address inside this app, or undefined.
 *
 * It comes from the address bar, so anybody can write it in a link: without this, signing in
 * could end on somebody else's site.
 */
export function returnAddress(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.startsWith('/')) return undefined
  try {
    // Reads it as the browser would: `//example.com` and `/\example.com` are other sites.
    const url = new URL(value, window.location.origin)
    if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return undefined
    return url.pathname + url.search + url.hash
  } catch {
    return undefined
  }
}
