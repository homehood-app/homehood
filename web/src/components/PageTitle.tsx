import { useRouter } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { useTabTitle } from '@/lib/use-tab-title'
import { cn } from '@/lib/utils'
import { SkeletonLine } from './ui/skeleton'

/**
 * The title of a page, which is also the title of the browser's tab. When the title is not what
 * the page is called, such as a greeting, `name` is: the tab shows it, and a screen reader says it
 * before the title.
 *
 * It takes the focus when the person comes from another page, so a screen reader says where
 * they are now. A page that focuses a field of its own passes `takesFocus={false}`. For the pages
 * with a `TopBar`, that is where it goes.
 *
 * A title that depends on the API needs a `name`, and is a skeleton while it `isLoading`.
 */
export function PageTitle({
  children,
  name = children,
  takesFocus = true,
  inTopBar = false,
  isLoading = false,
}: {
  children: string
  name?: string
  takesFocus?: boolean
  inTopBar?: boolean
  isLoading?: boolean
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const router = useRouter()

  useTabTitle(name)

  useEffect(() => {
    // On the first page there is nothing to say: the browser reads it from the top.
    const hasNavigated = router.state.resolvedLocation !== undefined
    if (takesFocus && hasNavigated) heading.current?.focus()
  }, [takesFocus, router])

  return (
    <h1
      ref={heading}
      tabIndex={-1}
      aria-busy={isLoading || undefined}
      className={cn(
        'font-bold wrap-anywhere',
        inTopBar
          ? // On phones the buttons leave little room, so a long title takes a second line.
            'line-clamp-2 text-lg leading-[1.3] tracking-[-0.01em] md:line-clamp-1 md:text-[22px]'
          : 'text-[28px] leading-[1.2] tracking-[-0.02em] lg:text-[32px]',
      )}
    >
      {isLoading ? (
        <>
          <span className="sr-only">{name}</span>
          <SkeletonLine className="w-36 md:w-48" />
        </>
      ) : (
        <>
          {name !== children && <span className="sr-only">{name}: </span>}
          {children}
        </>
      )}
    </h1>
  )
}
