import { useQuery } from '@tanstack/react-query'
import { Navigate, useNavigate, useParams } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { components } from '@/api/schema'
import { Avatar } from '@/components/Avatar'
import { toneAt, type AvatarTone } from '@/components/avatar-tones'
import { ErrorAlert } from '@/components/ErrorAlert'
import { GuestPage } from '@/components/GuestPage'
import { Loading } from '@/components/Loading'
import { PageTitle } from '@/components/PageTitle'
import { Button } from '@/components/ui/button'
import { Skeleton, SkeletonLine } from '@/components/ui/skeleton'
import { isPinBlocked, isWrongPin } from '@/modules/auth/pins/errors'
import { PIN_LENGTH } from '@/modules/auth/pins/fields'
import { PasswordProof } from '@/modules/auth/pins/PasswordProof'
import { PinBoxes } from '@/modules/auth/pins/PinBoxes'
import { usePasswordProof } from '@/modules/auth/pins/use-password-proof'
import { endSession, useSessionsOnDevice } from '@/session/store'
import { leaveAccount } from './close-account'
import { accountsOnDeviceQuery, useOpenAccount } from './queries'

/** Asks for the PIN of an account of this device, or for its password. */
export function OpenAccountPage() {
  const { sessionId } = useParams({ from: '/open-account/$sessionId' })
  return <OpenAccount key={sessionId} sessionId={sessionId} />
}

function OpenAccount({ sessionId }: { sessionId: string }) {
  // Blocked is the password too, because nothing else works.
  const [asksFor, setAsksFor] = useState<'pin' | 'password' | 'blocked'>('pin')
  const isOnDevice = useSessionsOnDevice().some(({ id }) => id === sessionId)
  const accounts = useQuery(accountsOnDeviceQuery)
  const index = accounts.data?.findIndex((account) => account.session_id === sessionId) ?? -1
  const account = accounts.data?.[index]
  const hasEnded = accounts.data !== undefined && !account

  useEffect(() => {
    if (hasEnded) endSession(sessionId, { onPurpose: false })
  }, [hasEnded, sessionId])

  if (!isOnDevice) return <Navigate to="/" replace />
  // Somebody turned it off, and choosing the account opens it.
  if (account && !account.has_pin) {
    return <Navigate to="/choose-account" search={{ redirect: undefined }} replace />
  }

  return (
    // Each one is a page of its own, which finds its place on the screen again.
    <GuestPage key={asksFor}>
      <div className="mb-7 flex flex-col items-center gap-3 text-center">
        {account ? (
          <Holder account={account} tone={toneAt(index)} />
        ) : (
          <Loading error={accounts.error} onRetry={() => void accounts.refetch()}>
            <HolderSkeleton />
          </Loading>
        )}
        <SwitchButton />
      </div>
      {asksFor === 'pin' ? (
        <TypePin
          sessionId={sessionId}
          onBlocked={() => setAsksFor('blocked')}
          onUsePassword={() => setAsksFor('password')}
        />
      ) : (
        <TypePassword
          sessionId={sessionId}
          email={account?.email}
          isPinBlocked={asksFor === 'blocked'}
          onUsePin={() => setAsksFor('pin')}
        />
      )}
    </GuestPage>
  )
}

const HOLDER = 'flex flex-col items-center gap-3'
const NAME = 'text-lg leading-[1.35] font-semibold'

function Holder({
  account,
  tone,
}: {
  account: components['schemas']['AccountOnDeviceResource']
  tone: AvatarTone
}) {
  return (
    <div className={HOLDER}>
      <Avatar name={account.name} size="lg" tone={tone} />
      <div className="wrap-anywhere">
        <p className={NAME}>{account.name}</p>
        <p className="text-sm text-muted-foreground">{account.email}</p>
      </div>
    </div>
  )
}

function HolderSkeleton() {
  return (
    <div className={HOLDER}>
      <Skeleton className="size-18 rounded-full" />
      <div className="flex flex-col items-center">
        <div className={NAME}>
          <SkeletonLine className="w-32" />
        </div>
        <div className="text-sm">
          <SkeletonLine className="w-40" />
        </div>
      </div>
    </div>
  )
}

function SwitchButton() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <Button
      variant="ghost"
      className="-mt-2"
      onClick={() => {
        leaveAccount()
        // Without the page this one was on, which another account may not have.
        void navigate({ to: '/choose-account', search: { redirect: undefined } })
      }}
    >
      {t('openAccount.switch')}
    </Button>
  )
}

/** The fourth number sends it. */
function TypePin({
  sessionId,
  onBlocked,
  onUsePassword,
}: {
  sessionId: string
  onBlocked: () => void
  onUsePassword: () => void
}) {
  const { t } = useTranslation()
  const [pin, setPin] = useState('')
  const open = useOpenAccount(sessionId)

  function type(value: string) {
    if (open.isPending) return
    setPin(value)
    if (value && open.isError) open.reset()
    if (value.length < PIN_LENGTH) return
    open.mutate(
      { pin: value },
      {
        onError: (error) => {
          if (isPinBlocked(error)) onBlocked()
          else setPin('')
        },
      },
    )
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="text-center">
          <PageTitle takesFocus={false}>{t('openAccount.pinTitle')}</PageTitle>
        </div>
        <PinBoxes
          autoFocus
          label={t('openAccount.pinTitle')}
          value={pin}
          onChange={type}
          error={isWrongPin(open.error) ? t('fields.pinWrong') : undefined}
        />
      </div>
      {!isWrongPin(open.error) && !isPinBlocked(open.error) && <ErrorAlert error={open.error} />}
      <Button variant="ghost" className="-mt-2 self-center" onClick={onUsePassword}>
        {t('openAccount.usePassword')}
      </Button>
    </>
  )
}

function TypePassword({
  sessionId,
  email,
  isPinBlocked,
  onUsePin,
}: {
  sessionId: string
  email: string | undefined
  isPinBlocked: boolean
  onUsePin: () => void
}) {
  const { t } = useTranslation()
  const open = useOpenAccount(sessionId)
  const { form, submit } = usePasswordProof(async (password) => {
    if (!open.isPending) await open.mutateAsync({ password })
  })

  return (
    <>
      <div className="text-center">
        <PageTitle takesFocus={false}>{t('openAccount.passwordTitle')}</PageTitle>
      </div>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <PasswordProof form={form} email={email} error={open.error} isPinBlocked={isPinBlocked} />
        <Button type="submit" size="lg" isPending={open.isPending}>
          {t('openAccount.submit')}
        </Button>
      </form>
      {!isPinBlocked && (
        <Button variant="ghost" className="-mt-2 self-center" onClick={onUsePin}>
          {t('openAccount.usePin')}
        </Button>
      )}
    </>
  )
}
