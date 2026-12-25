import { faCircleExclamation, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/utils'

const alertVariants = cva('flex items-start gap-3 rounded-lg border p-4 text-[15px]', {
  variants: {
    variant: {
      warning: 'border-warning-border bg-warning text-warning-foreground',
      error: 'border-error-border bg-error text-error-foreground',
    },
  },
  defaultVariants: { variant: 'error' },
})

const icons = { warning: faTriangleExclamation, error: faCircleExclamation }

/** Something the person has to know. An error is read aloud as soon as it shows. */
export function Alert({
  variant,
  className,
  children,
  ...props
}: ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div
      role={variant === 'warning' ? undefined : 'alert'}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      <Icon icon={icons[variant ?? 'error']} className="mt-0.5 size-4.5" />
      <div className="min-w-0 flex-1 wrap-anywhere">{children}</div>
    </div>
  )
}
