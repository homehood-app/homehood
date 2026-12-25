import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import * as z from 'zod'
import { ErrorAlert } from '@/components/ErrorAlert'
import { GuestPage } from '@/components/GuestPage'
import { PasswordField } from '@/components/PasswordField'
import { TextField } from '@/components/TextField'
import { TextLink } from '@/components/TextLink'
import { Button } from '@/components/ui/button'
import { describeProblem, problem, refusedFields, showRefusedFields } from '@/lib/forms'
import { accountFields, passwordTooLong } from '@/modules/accounts/fields'
import { AnotherAccountBackLink } from '@/modules/auth/AnotherAccountBackLink'
import { WelcomeTitle } from '@/modules/auth/WelcomeTitle'
import { useSignIn } from './queries'

export function SignInPage() {
  const { t } = useTranslation()
  const { email, password } = accountFields
  const signIn = useSignIn()
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(z.object({ email, password })),
    defaultValues: { email: '', password: '' },
  })
  const { errors } = formState

  const submit = handleSubmit((values) => {
    if (signIn.isPending) return
    signIn.mutate(values, {
      onError: (error) =>
        showRefusedFields(error, setError, {
          email: problem('emailInvalid'),
          password: passwordTooLong,
        }),
    })
  })

  return (
    <GuestPage>
      <AnotherAccountBackLink />
      <WelcomeTitle name={t('signIn.submit')} explanation={t('signIn.explanation')}>
        {t('signIn.title')}
      </WelcomeTitle>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4.5">
        <TextField
          {...register('email')}
          type="email"
          autoComplete="username"
          label={t('fields.email')}
          placeholder={t('fields.emailPlaceholder')}
          error={describeProblem(t, errors.email)}
        />
        <PasswordField
          {...register('password')}
          autoComplete="current-password"
          label={t('fields.password')}
          placeholder={t('fields.passwordPlaceholder')}
          error={describeProblem(t, errors.password)}
        />
        {!refusedFields(signIn.error, ['email', 'password']).length && (
          <ErrorAlert error={signIn.error} />
        )}
        <Button type="submit" size="lg" isPending={signIn.isPending}>
          {t('signIn.submit')}
        </Button>
      </form>
      <p className="text-center text-muted-foreground">
        {t('signIn.noAccount')} <TextLink to="/sign-up">{t('signIn.signUp')}</TextLink>
      </p>
    </GuestPage>
  )
}
