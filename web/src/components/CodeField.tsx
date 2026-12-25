import type { ComponentProps } from 'react'
import { Field, type FieldProps } from './Field'
import { InputOTP } from './ui/input-otp'

/** A field for a code of numbers, with a box for each one. */
export function CodeField({
  label,
  hint,
  error,
  isInvalid = false,
  'aria-describedby': describedBy,
  ...props
}: ComponentProps<typeof InputOTP> &
  FieldProps & {
    /** For an error whose text is somewhere else on the page. */
    isInvalid?: boolean
  }) {
  return (
    <Field label={label} hint={hint} error={error} aria-describedby={describedBy}>
      {(input) => (
        <InputOTP {...input} {...props} aria-invalid={isInvalid || input['aria-invalid']} />
      )}
    </Field>
  )
}
