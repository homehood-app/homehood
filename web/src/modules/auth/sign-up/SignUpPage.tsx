import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import * as z from 'zod'
import { ApiError } from '@/api/errors'
import { ErrorAlert } from '@/components/ErrorAlert'
import { GuestPage } from '@/components/GuestPage'
import { PasswordField } from '@/components/PasswordField'
import { TextField } from '@/components/TextField'
import { TextLink } from '@/components/TextLink'
import { Button } from '@/components/ui/button'
import { describeProblem, problem, refusedFields, showRefusedFields } from '@/lib/forms'
import { accountFields, PASSWORD_MIN, passwordTooLong } from '@/modules/accounts/fields'
import { AnotherAccountBackLink } from '@/modules/auth/AnotherAccountBackLink'
import { WelcomeTitle } from '@/modules/auth/WelcomeTitle'
import { useSignUp } from './queries'
import { waitingSignUp } from './waiting-sign-up'

export function SignUpPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { name, email, newPassword } = accountFields
  const signUp = useSignUp()
  // Somebody who comes back from the code page does not type it all again.
  const waiting = waitingSignUp.read()
  const { register, handleSubmit, setError, setFocus, formState } = useForm({
    resolver: zodResolver(z.object({ name, email, password: newPassword })),
    defaultValues: { name: waiting?.name ?? '', email: waiting?.email ?? '', password: '' },
  })
  const { errors } = formState

  const submit = handleSubmit((values) => {
    if (signUp.isPending) return
    signUp.mutate(values, {
      onSuccess: ({ status }) => {
        if (status === 'waiting_for_code') void navigate({ to: '/sign-up/code' })
      },
      onError: (error) => {
        if (isEmailInUse(error)) setFocus('email')
        showRefusedFields(error, setError, {
          name: problem('nameInvalid'),
          email: problem('emailInvalid'),
          password: passwordTooLong,
        })
      },
    })
  })
  const inUse = isEmailInUse(signUp.error)
  const isShownInFields =
    inUse || refusedFields(signUp.error, ['name', 'email', 'password']).length > 0

  return (
    <GuestPage>
      <AnotherAccountBackLink />
      <WelcomeTitle explanation={t('signUp.explanation')}>{t('signUp.title')}</WelcomeTitle>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4.5">
        <TextField
          {...register('name')}
          autoComplete="name"
          label={t('fields.name')}
          placeholder={t('fields.namePlaceholder')}
          error={describeProblem(t, errors.name)}
        />
        <TextField
          {...register('email', { onChange: () => inUse && signUp.reset() })}
          type="email"
          autoComplete="username"
          label={t('fields.email')}
          placeholder={t('fields.emailPlaceholder')}
          error={
            describeProblem(t, errors.email) ??
            (inUse && (
              <>
                {t('fields.emailInUse')}{' '}
                <TextLink className="ml-1" to="/sign-in">
                  {t('signUp.signIn')}
                </TextLink>
              </>
            ))
          }
        />
        <PasswordField
          {...register('password')}
          autoComplete="new-password"
          label={t('fields.password')}
          placeholder={t('fields.newPasswordPlaceholder')}
          hint={t('fields.passwordHint', { min: PASSWORD_MIN })}
          error={describeProblem(t, errors.password)}
        />
        {!isShownInFields && <ErrorAlert error={signUp.error} />}
        <Button type="submit" size="lg" isPending={signUp.isPending}>
          {t('signUp.submit')}
        </Button>
      </form>
      <p className="text-center text-muted-foreground">
        {t('signUp.hasAccount')} <TextLink to="/sign-in">{t('signUp.signIn')}</TextLink>
      </p>
    </GuestPage>
  )
}

function isEmailInUse(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'email_in_use'
}
