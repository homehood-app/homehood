import { createLink } from '@tanstack/react-router'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** A link inside a sentence. */
export const TextLink = createLink(({ className, ...props }: ComponentProps<'a'>) => (
  <a
    className={cn(
      'rounded-xs font-semibold text-primary underline-offset-4 hover:text-primary-dark hover:underline',
      className,
    )}
    {...props}
  />
))
