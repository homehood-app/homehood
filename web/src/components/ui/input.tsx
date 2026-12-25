import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Its text is 16px, so phones do not zoom in when it gets the focus. */
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-12.5 w-full min-w-0 rounded-md border-[1.5px] border-input bg-card px-4 text-base text-foreground placeholder:text-soft-foreground aria-invalid:border-error-edge',
        // The focus thickens the border inwards. The outline is only for high contrast modes, which
        // draw it even when it is transparent.
        'outline-transparent focus:inset-ring-1 focus:inset-ring-ring focus:not-aria-invalid:border-ring aria-invalid:focus:inset-ring-error-edge',
        // The browser paints a field that it fills in, over any background. An inner shadow covers that.
        'autofill:shadow-[inset_0_0_0_100px_var(--card)] autofill:[-webkit-text-fill-color:var(--foreground)]',
        className,
      )}
      {...props}
    />
  )
}
