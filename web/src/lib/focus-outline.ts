/** Keys that shortcuts of the browser and of the system start with, such as Alt+Tab. */
const MODIFIERS = ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta']

/**
 * Shows the outline of the focus only to whoever is using the keyboard, with `data-pointer` on
 * `<html>` while it is the mouse or a finger. `index.css` does the rest.
 *
 * `:focus-visible` alone is not enough. After Ctrl+Tab the browser thinks that the person uses the
 * keyboard, and a menu focuses the item under the mouse, so every item would get an outline.
 */
export function followFocusOutline() {
  const root = document.documentElement
  const onPointerDown = () => {
    root.dataset.pointer = ''
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const isShortcut = event.ctrlKey || event.altKey || event.metaKey
    if (!isShortcut && !MODIFIERS.includes(event.key)) delete root.dataset.pointer
  }
  // While capturing, before a menu moves the focus.
  window.addEventListener('pointerdown', onPointerDown, true)
  window.addEventListener('keydown', onKeyDown, true)
  return () => {
    window.removeEventListener('pointerdown', onPointerDown, true)
    window.removeEventListener('keydown', onKeyDown, true)
    delete root.dataset.pointer
  }
}
