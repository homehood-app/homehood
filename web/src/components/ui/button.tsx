import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps, MouseEvent } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-md border-[1.5px] border-transparent text-base leading-tight font-semibold whitespace-nowrap no-underline data-pending:cursor-progress data-pending:opacity-70',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary-dark',
        outline: 'border-input bg-transparent text-foreground hover:border-primary hover:bg-accent',
        ghost: 'bg-transparent text-primary hover:bg-accent hover:text-primary-dark',
        danger:
          'bg-error text-error-foreground hover:bg-destructive hover:text-destructive-foreground',
        // Inside an alert, in the colors of the alert.
        alert: 'border-current bg-transparent text-current hover:bg-accent',
      },
      size: {
        // Nothing a finger presses is smaller than 44px.
        default: 'min-h-11 px-5',
        // The main button of a form.
        lg: 'min-h-13 w-full rounded-lg px-7 text-[17px]',
        icon: 'size-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Gives the look to the child, such as a link. */
    asChild?: boolean
    /** What it does is on its way. It keeps the focus, and pressing it again does nothing. */
    isPending?: boolean
  }

export function Button({
  className,
  variant,
  size,
  asChild = false,
  isPending = false,
  type = 'button',
  onClick,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className)
  if (asChild) return <Slot.Root className={classes} onClick={onClick} {...props} />

  function press(event: MouseEvent<HTMLButtonElement>) {
    if (isPending) event.preventDefault()
    else onClick?.(event)
  }
  return (
    <button
      type={type}
      className={classes}
      aria-disabled={isPending || undefined}
      data-pending={isPending || undefined}
      onClick={press}
      {...props}
    />
  )
}
