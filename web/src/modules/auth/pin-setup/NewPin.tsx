import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { DialogClose, DialogForm } from '@/components/ui/dialog'
import { PIN_LENGTH } from '@/modules/auth/pins/fields'
import { PinBoxes } from '@/modules/auth/pins/PinBoxes'

/** Asks for a new PIN twice, one step after the other. */
export function NewPin({
  submitLabel,
  onSubmit,
  isPending,
  error,
}: {
  submitLabel: string
  onSubmit: (pin: string) => void
  isPending: boolean
  error: unknown
}) {
  const { t } = useTranslation()
  const [chosen, setChosen] = useState<string>()

  if (chosen === undefined) {
    return (
      <PinStep
        key="choose"
        title={t('pin.createTitle')}
        description={t('pin.createText')}
        submitLabel={t('common.continue')}
        onSubmit={setChosen}
        cancel={
          <DialogClose asChild>
            <Button variant="ghost">{t('common.cancel')}</Button>
          </DialogClose>
        }
      />
    )
  }
  return (
    <PinStep
      key="repeat"
      title={t('pin.repeatTitle')}
      description={t('pin.repeatText')}
      submitLabel={submitLabel}
      expected={chosen}
      onSubmit={onSubmit}
      isPending={isPending}
      error={error}
      cancel={
        <Button variant="ghost" onClick={() => !isPending && setChosen(undefined)}>
          {t('common.back')}
        </Button>
      }
    />
  )
}

function PinStep({
  title,
  description,
  submitLabel,
  cancel,
  expected,
  onSubmit,
  isPending = false,
  error,
}: {
  title: string
  description: string
  submitLabel: string
  cancel: ReactNode
  /** What the PIN has to be equal to. */
  expected?: string
  onSubmit: (pin: string) => void
  isPending?: boolean
  error?: unknown
}) {
  const { t } = useTranslation()
  const [pin, setPin] = useState('')
  const [problem, setProblem] = useState<'incomplete' | 'different'>()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (isPending) return
    if (pin.length < PIN_LENGTH) return setProblem('incomplete')
    if (expected !== undefined && pin !== expected) {
      setPin('')
      return setProblem('different')
    }
    onSubmit(pin)
  }

  return (
    <DialogForm
      title={title}
      description={description}
      onSubmit={submit}
      footer={
        <>
          {cancel}
          <Button type="submit" isPending={isPending}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <PinBoxes
        autoFocus
        label={title}
        value={pin}
        onChange={(value) => {
          if (isPending) return
          setPin(value)
          if (value) setProblem(undefined)
        }}
        error={
          problem &&
          (problem === 'different'
            ? t('fields.pinsDiffer')
            : t('fields.codeInvalid', { length: PIN_LENGTH }))
        }
      />
      <ErrorAlert error={error} />
    </DialogForm>
  )
}
