import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useEffect, useId, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import * as z from 'zod'
import { ApiError } from '@/api/errors'
import { CodeField } from '@/components/CodeField'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PageTitle } from '@/components/PageTitle'
import { Button } from '@/components/ui/button'
import { describeError } from '@/lib/errors'
import { describeProblem } from '@/lib/forms'
import { CODE_LENGTH, codeField } from './fields'

type CodeFormProps = {
  /** Where the code was sent. */
  email: string
  onSubmit: (code: string) => void
  isSubmitting: boolean
  onSendAnother: () => void
  isSending: boolean
  hasSentAnother: boolean
  error: unknown
  /** What the person can do about the error, besides trying again. */
  errorAction?: ReactNode
  /** More to do, under the button that sends another code. */
  children?: ReactNode
}

/** Where a person types the code from their email. */
export function CodeForm({
  email,
  onSubmit,
  isSubmitting,
  onSendAnother,
  isSending,
  hasSentAnother,
  error,
  errorAction,
  children,
}: CodeFormProps) {
  const { t, i18n } = useTranslation()
  const explanationId = useId()
  const { control, handleSubmit, reset, setFocus } = useForm({
    resolver: zodResolver(z.object({ code: codeField })),
    defaultValues: { code: '' },
  })
  const isBusy = isSubmitting || isSending
  const isExplained = Boolean(error) && describeError(error, t, i18n.language) !== null
  const isWrongCode = error instanceof ApiError && error.code === 'wrong_or_expired_code'

  const startAgain = useCallback(() => {
    // After a reset the form does not know its field until the next render, so the focus goes
    // first.
    setFocus('code')
    reset()
  }, [setFocus, reset])

  useEffect(() => {
    // Only a wrong code is typed again. After any other error the same one may still work.
    if (isWrongCode) startAgain()
  }, [error, isWrongCode, startAgain])

  return (
    <>
      <PageTitle takesFocus={false}>{t('code.title')}</PageTitle>
      <p id={explanationId} className="wrap-anywhere text-muted-foreground">
        <Trans
          i18nKey="code.sent"
          values={{ email }}
          components={{ email: <strong className="font-semibold text-foreground" /> }}
        />
      </p>
      <form
        noValidate
        onSubmit={handleSubmit(({ code }) => {
          if (!isBusy) onSubmit(code)
        })}
        className="flex flex-col gap-5"
      >
        <Controller
          name="code"
          control={control}
          render={({ field, fieldState }) => (
            <CodeField
              {...field}
              // The page is only this field, and the explanation is read with it.
              autoFocus
              aria-describedby={explanationId}
              length={CODE_LENGTH}
              label={t('fields.code')}
              // An error of the API shows in its place.
              hint={isExplained ? undefined : t('code.hint')}
              error={describeProblem(t, fieldState.error)}
              isInvalid={isWrongCode && isExplained && !fieldState.isDirty}
            />
          )}
        />
        <ErrorAlert error={error}>{errorAction}</ErrorAlert>
        <Button type="submit" size="lg" isPending={isSubmitting}>
          {t('code.submit')}
        </Button>
      </form>
      <div className="flex flex-col items-center gap-1">
        <p role="status" className="text-center text-sm text-success-foreground">
          {hasSentAnother && t('code.sentAnother')}
        </p>
        <Button
          variant="ghost"
          isPending={isSending}
          onClick={() => {
            if (isBusy) return
            // The numbers there belong to the code that stops working.
            startAgain()
            onSendAnother()
          }}
        >
          {t('code.sendAnother')}
        </Button>
        {children}
      </div>
    </>
  )
}
