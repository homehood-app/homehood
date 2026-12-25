import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Field, type FieldProps } from './Field'
import { Input } from './ui/input'

export type TextFieldProps = ComponentProps<'input'> &
  FieldProps & {
    /** A button inside the field, at its end. */
    end?: ReactNode
  }

/** A field for a line of text. */
export function TextField({
  label,
  hint,
  error,
  end,
  className,
  'aria-describedby': describedBy,
  ...props
}: TextFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} aria-describedby={describedBy}>
      {(input) => (
        <div className="relative">
          <Input {...input} className={cn(end && 'pr-12', className)} {...props} />
          {end && <div className="absolute top-[3px] right-[3px]">{end}</div>}
        </div>
      )}
    </Field>
  )
}
