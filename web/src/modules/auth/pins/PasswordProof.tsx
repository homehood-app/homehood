import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PasswordField } from '@/components/PasswordField'
import { Alert } from '@/components/ui/alert'
import { describeProblem, refusedFields } from '@/lib/forms'
import { isWrongPassword } from './errors'
import type { PasswordForm } from './use-password-proof'

/** The fields of `usePasswordProof`, with what went wrong. */
export function PasswordProof({
  form,
  email,
  error,
  isPinBlocked = false,
}: {
  form: PasswordForm
  /** Whose password it is, for password managers. */
  email: string | undefined
  error: unknown
  /** Says why it is not the PIN. */
  isPinBlocked?: boolean
}) {
  const { t } = useTranslation()
  const warningId = useId()
  const isShownInField = isWrongPassword(error) || refusedFields(error, ['password']).length > 0
  return (
    <>
      {isPinBlocked && (
        <Alert variant="warning" id={warningId}>
          {t('openAccount.pinBlocked')}
        </Alert>
      )}
      <input type="text" autoComplete="username" value={email ?? ''} readOnly hidden />
      <PasswordField
        {...form.register('password')}
        autoFocus
        autoComplete="current-password"
        label={t('fields.password')}
        placeholder={t('fields.passwordPlaceholder')}
        error={describeProblem(t, form.formState.errors.password)}
        aria-describedby={isPinBlocked ? warningId : undefined}
      />
      {!isShownInField && <ErrorAlert error={error} />}
    </>
  )
}
