import { OTPInput, REGEXP_ONLY_DIGITS, type SlotProps } from 'input-otp'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * An input for a code of numbers. It is a single input, so pasting and the code that the phone
 * suggests work as in any other. The boxes only show what is in it.
 */
export function InputOTP({
  length,
  isSecret = false,
  ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'maxLength' | 'children'> & {
  length: number
  /** Shows dots in place of the numbers, in boxes that fill the width. */
  isSecret?: boolean
  value: string
  onChange: (value: string) => void
}) {
  return (
    <OTPInput
      // A screen reader does not say the numbers either.
      type={isSecret ? 'password' : undefined}
      maxLength={length}
      pattern={REGEXP_ONLY_DIGITS}
      // Takes "482 913" and "482-913" too, as some people copy it.
      pasteTransformer={(text) => text.replace(/\D/g, '')}
      // Room for the button of a password manager would make phones scroll sideways, and a code
      // from an email is not in one.
      pushPasswordManagerStrategy="none"
      containerClassName="group"
      render={({ slots }) => (
        <div aria-hidden="true" className="flex w-full gap-2">
          {slots.map((slot, index) => (
            <Slot key={index} isSecret={isSecret} {...slot} />
          ))}
        </div>
      )}
      {...props}
    />
  )
}

function Slot({ char, isActive, hasFakeCaret, isSecret }: SlotProps & { isSecret: boolean }) {
  return (
    <div
      data-active={isActive || undefined}
      className={cn(
        !isSecret && 'max-w-16',
        'grid h-14 min-w-0 flex-1 place-items-center rounded-md border-[1.5px] border-input bg-card text-2xl font-semibold tabular-nums outline-transparent group-has-aria-invalid:border-error-edge data-active:border-ring data-active:inset-ring-1 data-active:inset-ring-ring data-active:outline-3 group-has-aria-invalid:data-active:border-error-edge group-has-aria-invalid:data-active:inset-ring-error-edge',
      )}
    >
      {char && isSecret ? <div className="size-2.5 rounded-full bg-current" /> : char}
      {hasFakeCaret && (
        <div className="h-6 w-0.5 animate-caret-blink bg-foreground motion-reduce:animate-none" />
      )}
    </div>
  )
}
