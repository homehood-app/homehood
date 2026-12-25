import { zodResolver } from '@hookform/resolvers/zod'
import type { TFunction } from 'i18next'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import * as z from 'zod'
import { ApiError } from '@/api/errors'
import { BackLink } from '@/components/BackLink'
import { ErrorAlert } from '@/components/ErrorAlert'
import { GuestPage } from '@/components/GuestPage'
import { PageTitle } from '@/components/PageTitle'
import { TextField } from '@/components/TextField'
import { TextLink } from '@/components/TextLink'
import { Button } from '@/components/ui/button'
import { describeProblem, problem, refusedFields, showRefusedFields } from '@/lib/forms'
import { accountFields } from '@/modules/accounts/fields'
import { CodeForm } from '@/modules/auth/confirmation-codes/CodeForm'
import { useConfirmSignUp, useSendSignUpCode } from './queries'
import { waitingSignUp } from './waiting-sign-up'

type SignUp = NonNullable<ReturnType<typeof waitingSignUp.read>>

export function SignUpCodePage() {
  // The route sends whoever has no sign-up waiting to the sign-up page.
  const [signUp, setSignUp] = useState(waitingSignUp.read)
  const [isCorrecting, setIsCorrecting] = useState(false)
  if (!signUp) return null

  function changeEmail(email: string) {
    const changed = { ...signUp!, email }
    waitingSignUp.save(changed)
    setSignUp(changed)
    setIsCorrecting(false)
  }

  return (
    // Each one is a page of its own, which finds its place on the screen again.
    <GuestPage key={isCorrecting ? 'email' : 'code'}>
      {isCorrecting ? (
        <CorrectEmail
          signUp={signUp}
          onCorrected={changeEmail}
          onCancel={() => setIsCorrecting(false)}
        />
      ) : (
        <TypeCode signUp={signUp} onCorrectEmail={() => setIsCorrecting(true)} />
      )}
    </GuestPage>
  )
}

function TypeCode({ signUp, onCorrectEmail }: { signUp: SignUp; onCorrectEmail: () => void }) {
  const { t } = useTranslation()
  const confirm = useConfirmSignUp(signUp.signUpId)
  const send = useSendSignUpCode(signUp.signUpId)
  const error = confirm.error ?? send.error

  return (
    <>
      <BackLink to="/sign-up" />
      <CodeForm
        email={signUp.email}
        onSubmit={(code) => {
          send.reset()
          confirm.mutate(code)
        }}
        isSubmitting={confirm.isPending}
        onSendAnother={() => {
          confirm.reset()
          send.mutate(undefined)
        }}
        isSending={send.isPending}
        hasSentAnother={send.isSuccess}
        error={error}
        errorAction={errorAction(error, t)}
      >
        <Button variant="ghost" onClick={onCorrectEmail}>
          {t('code.correctEmail')}
        </Button>
      </CodeForm>
    </>
  )
}

function CorrectEmail({
  signUp,
  onCorrected,
  onCancel,
}: {
  signUp: SignUp
  onCorrected: (email: string) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const send = useSendSignUpCode(signUp.signUpId)
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(z.object({ email: accountFields.email })),
    defaultValues: { email: signUp.email },
  })

  const submit = handleSubmit(({ email }) => {
    if (send.isPending) return
    send.mutate(email, {
      onSuccess: (sent) => onCorrected(sent.email),
      onError: (error) => showRefusedFields(error, setError, { email: problem('emailInvalid') }),
    })
  })

  return (
    <>
      <PageTitle>{t('correctEmail.title')}</PageTitle>
      <p className="text-muted-foreground">{t('correctEmail.explanation')}</p>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4.5">
        <TextField
          {...register('email')}
          type="email"
          autoComplete="email"
          label={t('fields.email')}
          placeholder={t('fields.emailPlaceholder')}
          error={describeProblem(t, formState.errors.email)}
        />
        {!refusedFields(send.error, ['email']).length && (
          <ErrorAlert error={send.error}>{errorAction(send.error, t)}</ErrorAlert>
        )}
        <Button type="submit" size="lg" isPending={send.isPending}>
          {t('correctEmail.submit')}
        </Button>
      </form>
      <Button variant="ghost" className="self-center" onClick={onCancel}>
        {t('common.back')}
      </Button>
    </>
  )
}

/** Where to go when this sign-up cannot continue. */
function errorAction(error: unknown, t: TFunction) {
  if (!(error instanceof ApiError)) return null
  if (error.code === 'email_in_use') {
    return (
      <TextLink to="/sign-in" className="text-current hover:text-current">
        {t('signUp.signIn')}
      </TextLink>
    )
  }
  if (error.code === 'sign_up_not_found') {
    return (
      <TextLink to="/sign-up" className="text-current hover:text-current">
        {t('signIn.signUp')}
      </TextLink>
    )
  }
  return null
}
