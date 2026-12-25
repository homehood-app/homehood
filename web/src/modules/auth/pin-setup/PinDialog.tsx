import { useMutation, useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { components } from '@/api/schema'
import { CodeField } from '@/components/CodeField'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogForm } from '@/components/ui/dialog'
import { accountQuery } from '@/modules/accounts/queries'
import { isPinBlocked, isWrongPin } from '@/modules/auth/pins/errors'
import { PIN_LENGTH } from '@/modules/auth/pins/fields'
import { PasswordProof } from '@/modules/auth/pins/PasswordProof'
import { usePasswordProof } from '@/modules/auth/pins/use-password-proof'
import { NewPin } from './NewPin'
import { useChangePin, useCheckProof, useTurnOffPin, useTurnOnPin } from './queries'

export type PinAction = 'create' | 'change' | 'turn-off'
type Proof = components['schemas']['PinOrPasswordRequest']

/** The window where a person creates, changes or turns off the PIN of the account in use. */
export function PinDialog({
  action,
  onClose,
  onCloseAutoFocus,
}: {
  /** Nothing keeps it closed. */
  action: PinAction | undefined
  onClose: () => void
  /** What takes the focus when it closes. Without it, what had it before. */
  onCloseAutoFocus?: (event: Event) => void
}) {
  return (
    <Dialog open={action !== undefined} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
        {action === 'create' && <CreatePin onDone={onClose} />}
        {action === 'change' && <ChangePin onDone={onClose} />}
        {action === 'turn-off' && <TurnOffPin onDone={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function CreatePin({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const turnOn = useTurnOnPin()
  return (
    <NewPin
      submitLabel={t('pin.turnOn')}
      onSubmit={(pin) => turnOn.mutate(pin, { onSuccess: onDone })}
      isPending={turnOn.isPending}
      error={turnOn.error}
    />
  )
}

function ChangePin({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const [proof, setProof] = useState<Proof>()
  const check = useCheckProof()
  const change = useChangePin()

  if (!proof) {
    return (
      <GiveProof
        title={t('pin.change')}
        submitLabel={t('common.continue')}
        send={async (given) => {
          await check.mutateAsync(given)
          setProof(given)
        }}
      />
    )
  }
  return (
    <NewPin
      submitLabel={t('pin.change')}
      onSubmit={(newPin) => change.mutate({ ...proof, new_pin: newPin }, { onSuccess: onDone })}
      isPending={change.isPending}
      error={change.error}
    />
  )
}

function TurnOffPin({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const turnOff = useTurnOffPin()
  return (
    <GiveProof
      title={t('pin.turnOff')}
      description={t('pin.turnOffText')}
      submitLabel={t('pin.turnOff')}
      send={async (proof) => {
        await turnOff.mutateAsync(proof)
        onDone()
      }}
    />
  )
}

type ProofStep = {
  title: string
  description?: string
  submitLabel: string
  /** Fails with the API's error. */
  send: (proof: Proof) => Promise<void>
}

/** The step that asks for the current PIN, or for the password. */
function GiveProof(step: ProofStep) {
  // Blocked is the password too, because nothing else works.
  const [asksFor, setAsksFor] = useState<'pin' | 'password' | 'blocked'>('pin')
  if (asksFor === 'pin') {
    return (
      <GivePin
        {...step}
        onBlocked={() => setAsksFor('blocked')}
        onUsePassword={() => setAsksFor('password')}
      />
    )
  }
  return (
    <GivePassword
      {...step}
      isPinBlocked={asksFor === 'blocked'}
      onUsePin={() => setAsksFor('pin')}
    />
  )
}

function GivePin({
  title,
  description,
  submitLabel,
  send,
  onBlocked,
  onUsePassword,
}: ProofStep & { onBlocked: () => void; onUsePassword: () => void }) {
  const { t } = useTranslation()
  const [pin, setPin] = useState('')
  const [isIncomplete, setIsIncomplete] = useState(false)
  const { mutate, reset, isPending, isError, error } = useMutation({ mutationFn: send })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (isPending) return
    if (pin.length < PIN_LENGTH) return setIsIncomplete(true)
    mutate(
      { pin },
      {
        onError: (refusal) => {
          if (isPinBlocked(refusal)) onBlocked()
          else if (isWrongPin(refusal)) setPin('')
        },
      },
    )
  }

  function describe() {
    if (isIncomplete) return t('fields.codeInvalid', { length: PIN_LENGTH })
    return isWrongPin(error) ? t('fields.pinWrong') : undefined
  }

  return (
    <DialogForm
      title={title}
      description={description}
      onSubmit={submit}
      footer={<Buttons submitLabel={submitLabel} isPending={isPending} />}
    >
      <CodeField
        isSecret
        autoFocus
        length={PIN_LENGTH}
        label={t('fields.currentPin')}
        value={pin}
        onChange={(value) => {
          if (isPending) return
          setPin(value)
          setIsIncomplete(false)
          if (value && isError) reset()
        }}
        error={describe()}
      />
      {!isWrongPin(error) && !isPinBlocked(error) && <ErrorAlert error={error} />}
      <ProofButton onClick={onUsePassword}>{t('openAccount.usePassword')}</ProofButton>
    </DialogForm>
  )
}

function GivePassword({
  title,
  description,
  submitLabel,
  send,
  isPinBlocked,
  onUsePin,
}: ProofStep & { isPinBlocked: boolean; onUsePin: () => void }) {
  const { t } = useTranslation()
  const { data: account } = useQuery(accountQuery)
  const { mutateAsync, isPending, error } = useMutation({ mutationFn: send })
  const { form, submit } = usePasswordProof(async (password) => {
    if (!isPending) await mutateAsync({ password })
  })
  return (
    <DialogForm
      title={title}
      description={description}
      onSubmit={submit}
      footer={<Buttons submitLabel={submitLabel} isPending={isPending} />}
    >
      <PasswordProof form={form} email={account?.email} error={error} isPinBlocked={isPinBlocked} />
      {!isPinBlocked && <ProofButton onClick={onUsePin}>{t('openAccount.usePin')}</ProofButton>}
    </DialogForm>
  )
}

function Buttons({ submitLabel, isPending }: { submitLabel: string; isPending: boolean }) {
  const { t } = useTranslation()
  return (
    <>
      <DialogClose asChild>
        <Button variant="ghost">{t('common.cancel')}</Button>
      </DialogClose>
      <Button type="submit" isPending={isPending}>
        {submitLabel}
      </Button>
    </>
  )
}

/** Its text lines up with the field above. */
function ProofButton(props: { onClick: () => void; children: string }) {
  return <Button variant="ghost" className="-my-2 -ml-3 self-start px-3" {...props} />
}
