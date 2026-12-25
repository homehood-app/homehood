import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * The shape of something that is loading. It takes the space of what comes in its place.
 *
 * `skeleton`, in index.css, keeps it invisible for a moment, so that nothing flashes when the
 * answer comes fast.
 */
export function Skeleton({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      aria-hidden="true"
      className={cn('block shrink-0 skeleton rounded-md bg-muted', className)}
      {...props}
    />
  )
}

/** The shape of one line of text, as tall as a line is in its place. `className` gives the width. */
export function SkeletonLine({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span aria-hidden="true" className="flex h-[1lh] items-center">
      <Skeleton className={cn('h-[0.8em] max-w-full shrink rounded-full', className)} {...props} />
    </span>
  )
}

/**
 * The shape of a text that is already known, in as many lines as it takes at any width. The text
 * only gives the size: nobody sees it or hears it.
 */
export function SkeletonText({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="relative block w-fit overflow-hidden">
      <span className="invisible">{children}</span>
      {/* More lines than any of these texts has. What the text does not need is cut. */}
      <span className="absolute inset-0">
        {[1, 2, 3, 4].map((line) => (
          <SkeletonLine key={line} className="w-full" />
        ))}
      </span>
    </span>
  )
}
