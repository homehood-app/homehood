import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { BackLink } from '@/components/BackLink'
import { CodeForm } from '@/modules/auth/confirmation-codes/CodeForm'
import { useConfirmEmail, useSendEmailCode } from './queries'
import { waitingAccount } from './waiting-account'

/** Confirms the address of an account that exists since before confirmation was asked for. */
export function ConfirmEmailPage() {
  const navigate = useNavigate()
  // The route sends whoever asked for no code to the home page, where the button is.
  const [waiting] = useState(waitingAccount.read)
  const confirm = useConfirmEmail()
  const send = useSendEmailCode()
  if (!waiting) return null

  return (
    <main className="mx-auto flex w-full max-w-112 flex-col gap-5 px-6 pt-4 pb-10 lg:mx-0 lg:max-w-116 lg:px-8 lg:pt-8">
      <BackLink to="/" />
      <CodeForm
        email={waiting.email}
        onSubmit={(code) => {
          send.reset()
          confirm.mutate(code, { onSuccess: () => void navigate({ to: '/' }) })
        }}
        isSubmitting={confirm.isPending}
        onSendAnother={() => {
          confirm.reset()
          send.mutate()
        }}
        isSending={send.isPending}
        hasSentAnother={send.isSuccess}
        error={confirm.error ?? send.error}
      />
    </main>
  )
}
