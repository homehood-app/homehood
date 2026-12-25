import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Logo } from './Logo'
import { LanguageButton, ThemeButton } from './preferences'
import { WelcomePanel } from './WelcomePanel'

/**
 * The layout of the pages before signing in. On computers the `WelcomePanel` fills the left side.
 * On phones and tablets there is only the form, under a line with the brand.
 */
export function GuestPage({ children }: { children: ReactNode }) {
  const form = useFirstHeight()
  return (
    <div className="flex min-h-svh flex-col lg:grid lg:grid-cols-2">
      <WelcomePanel className="hidden lg:sticky lg:top-0 lg:block lg:h-svh" />
      <div className="flex grow flex-col lg:relative">
        <header className="flex h-17 shrink-0 items-center justify-between pr-3 pl-6 lg:absolute lg:top-8 lg:right-8 lg:h-auto lg:p-0">
          <Logo size="medium" className="lg:hidden" />
          <div className="flex lg:gap-1">
            <LanguageButton />
            <ThemeButton />
          </div>
        </header>
        {/* On computers, the same space above and below. It shrinks on short windows, but the page
            never goes under the buttons on top. */}
        <main className="mx-auto w-full max-w-112 px-6 pb-6 lg:flex lg:max-w-100 lg:grow lg:flex-col lg:gap-5 lg:p-0 lg:before:min-h-16 lg:before:flex-1 lg:after:min-h-5 lg:after:flex-1">
          {/* On phones, half of the height that the line on top (4.25rem) leaves free, counting as
              much again below the form, so that it sits a little above the middle. `svh` does not
              change while the bars of the browser come and go. */}
          <div
            ref={form}
            className="mt-[max(0px,calc((100svh-8.5rem-var(--first-height,0px))/2))] flex flex-col gap-5 lg:mt-0"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

/**
 * Keeps the height that an element starts with in its `--first-height`. Centered by it, and not
 * by the height of the moment, the form stays where it is when an error makes it taller.
 */
function useFirstHeight() {
  const ref = useRef<HTMLDivElement>(null)
  const { i18n } = useTranslation()

  useLayoutEffect(() => {
    let width = window.innerWidth
    let isOver = false
    function measure() {
      if (isOver || !ref.current) return
      ref.current.style.setProperty('--first-height', `${ref.current.offsetHeight}px`)
    }
    // Other widths, languages and fonts break the lines elsewhere. A window that is only shorter
    // may have the keyboard open.
    function measureNewWidth() {
      if (window.innerWidth === width) return
      width = window.innerWidth
      measure()
    }
    measure()
    if (document.fonts?.status === 'loading') void document.fonts.ready.then(measure)
    window.addEventListener('resize', measureNewWidth)
    return () => {
      isOver = true
      window.removeEventListener('resize', measureNewWidth)
    }
  }, [i18n.language])

  return ref
}
