import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons'
import { useId, type ComponentProps } from 'react'
import { Icon } from '@/components/Icon'
import { InputOTP } from '@/components/ui/input-otp'
import { PIN_LENGTH } from './fields'

/**
 * Where a person types a PIN, under a title that already says what to type. The line for the error
 * is always there, so nothing moves when one shows.
 */
export function PinBoxes({
  label,
  error,
  ...props
}: Omit<ComponentProps<typeof InputOTP>, 'length' | 'isSecret'> & {
  /** For screen readers: the same as the title. */
  label: string
  error?: string
}) {
  const errorId = useId()
  return (
    <div className="flex flex-col gap-3">
      <InputOTP
        isSecret
        length={PIN_LENGTH}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error && errorId}
        {...props}
      />
      <p
        id={errorId}
        role="alert"
        className="flex min-h-5.25 items-center justify-center gap-1 text-[13px] leading-4 font-medium text-error-foreground"
      >
        {error && (
          <>
            <Icon icon={faCircleExclamation} className="size-3" />
            {error}
          </>
        )}
      </p>
    </div>
  )
}
