import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useId, type ReactNode } from 'react'
import { Icon } from './Icon'

/** What the input of a field needs so that screen readers know its label, its error and its hint. */
type InputProps = {
  id: string
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
}

export type FieldProps = {
  label: string
  hint?: string
  error?: ReactNode
  'aria-describedby'?: string
}

/**
 * The label of an input with what is wrong beside it, and the hint under the input. An error that
 * fits in the line of the label moves nothing on the page, so keep its text short.
 */
export function Field({
  label,
  hint,
  error,
  'aria-describedby': describedBy,
  children,
}: FieldProps & { children: (input: InputProps) => ReactNode }) {
  const id = useId()
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {/*
        The line of the error is shorter than the label's. With the same height, aligning the two
        baselines would make the row 1px taller and move the input.
      */}
      <div className="flex items-baseline-last justify-between gap-3">
        <label htmlFor={id} className="shrink-0 text-sm font-semibold">
          {label}
        </label>
        {error && (
          <p
            id={errorId}
            className="text-right text-[13px] leading-4 font-medium text-error-foreground"
          >
            <Icon icon={faCircleExclamation} className="mr-1 inline-block size-3 align-[-1.5px]" />
            {error}
          </p>
        )}
      </div>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby':
          [describedBy, error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined,
      })}
      {hint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
