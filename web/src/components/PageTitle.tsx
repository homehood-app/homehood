import { useRouter } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { useTabTitle } from '@/lib/use-tab-title'

/**
 * The title of a page, which is also the title of the browser's tab.
 *
 * It takes the focus when the person comes from another page, so a screen reader says where
 * they are now. A page that focuses a field of its own passes `takesFocus={false}`.
 */
export function PageTitle({
  children,
  takesFocus = true,
}: {
  children: string
  takesFocus?: boolean
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const router = useRouter()

  useTabTitle(children)

  useEffect(() => {
    // On the first page there is nothing to say: the browser reads it from the top.
    const hasNavigated = router.state.resolvedLocation !== undefined
    if (takesFocus && hasNavigated) heading.current?.focus()
  }, [takesFocus, router])

  return (
    <h1
      ref={heading}
      tabIndex={-1}
      className="text-[28px] leading-[1.2] font-bold tracking-[-0.02em] wrap-anywhere lg:text-[32px]"
    >
      {children}
    </h1>
  )
}
