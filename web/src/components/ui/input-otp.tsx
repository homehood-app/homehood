import { OTPInput, REGEXP_ONLY_DIGITS, type SlotProps } from 'input-otp'
import type { ComponentProps } from 'react'

/**
 * An input for a code of numbers. It is a single input, so pasting and the code that the phone
 * suggests work as in any other. The boxes only show what is in it.
 */
export function InputOTP({
  length,
  ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'maxLength' | 'children'> & {
  length: number
  value: string
  onChange: (value: string) => void
}) {
  return (
    <OTPInput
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
            <Slot key={index} {...slot} />
          ))}
        </div>
      )}
      {...props}
    />
  )
}

function Slot({ char, isActive, hasFakeCaret }: SlotProps) {
  return (
    <div
      data-active={isActive || undefined}
      className="grid h-14 max-w-16 min-w-0 flex-1 place-items-center rounded-md border-[1.5px] border-input bg-card text-2xl font-semibold tabular-nums outline-transparent group-has-aria-invalid:border-error-edge data-active:border-ring data-active:inset-ring-1 data-active:inset-ring-ring data-active:outline-3 group-has-aria-invalid:data-active:border-error-edge group-has-aria-invalid:data-active:inset-ring-error-edge"
    >
      {char}
      {hasFakeCaret && (
        <div className="h-6 w-0.5 animate-caret-blink bg-foreground motion-reduce:animate-none" />
      )}
    </div>
  )
}
