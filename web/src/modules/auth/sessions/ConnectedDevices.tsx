import { faRightFromBracket } from '@fortawesome/free-solid-svg-icons'
import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { components } from '@/api/schema'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Icon } from '@/components/Icon'
import { IconChip } from '@/components/IconChip'
import { Loading } from '@/components/Loading'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton, SkeletonLine, SkeletonText } from '@/components/ui/skeleton'
import { describeDevice, describeLastUse } from './devices'
import { devicesQuery, useDisconnectDevice, useSignOut } from './queries'

// Shared with the skeleton, so that nothing moves when the devices come.
const CARD = 'px-4 min-[400px]:px-6'
const LIST = '-mt-3 mb-5'
const ROW = 'flex min-h-16 items-center gap-3 border-t py-3 first:border-t-0'
const FOOTER = 'flex flex-wrap items-center gap-x-4 gap-y-2'

/** Where the account is signed in, and how to sign out of there. */
export function ConnectedDevices() {
  const { t, i18n } = useTranslation()
  const devices = useQuery(devicesQuery)
  const disconnect = useDisconnectDevice()
  const signOut = useSignOut()
  const signOutEverywhere = useSignOut({ everywhere: true })
  const heading = useRef<HTMLHeadingElement>(null)
  const [disconnected, setDisconnected] = useState('')

  function disconnectDevice(device: components['schemas']['DeviceResource'], name: string) {
    if (disconnect.isPending) return
    setDisconnected('')
    disconnect.mutate(device, {
      onSuccess: () => {
        setDisconnected(t('account.disconnected', { device: name }))
        // The button that had the focus is gone.
        heading.current?.focus()
      },
    })
  }

  return (
    <section className="flex w-full max-w-150 flex-col gap-3">
      <div>
        <h2 ref={heading} tabIndex={-1} className="text-[17px] leading-[1.4] font-semibold">
          {t('account.devices')}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{t('account.devicesExplanation')}</p>
      </div>
      <p role="status" className="text-sm text-success-foreground empty:hidden">
        {disconnected}
      </p>
      <ErrorAlert error={signOutEverywhere.error ?? signOut.error ?? disconnect.error} />
      {devices.data ? (
        <Card className={CARD}>
          <ul className={LIST}>
            {devices.data.map((device) => {
              const { name, icon } = describeDevice(device.user_agent, t)
              return (
                <li key={device.session_id} className={ROW}>
                  <IconChip icon={icon} />
                  <div className="min-w-0 flex-1">
                    <p className="leading-[1.35] font-semibold">{name}</p>
                    <p className="text-sm text-muted-foreground">
                      {device.is_current
                        ? t('account.thisDevice')
                        : describeLastUse(device.last_used_at, t, i18n.language)}
                    </p>
                  </div>
                  {device.is_current ? (
                    <Button
                      variant="ghost"
                      className="-mr-2 px-3 text-[15px] min-[400px]:-mr-3"
                      aria-label={t('account.signOutLabel')}
                      isPending={signOut.isPending}
                      onClick={() => signOut.mutate()}
                    >
                      {t('account.signOut')}
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      className="-mr-2 px-3 text-[15px] min-[400px]:-mr-3"
                      aria-label={t('account.disconnectLabel', { device: name })}
                      isPending={
                        disconnect.isPending &&
                        disconnect.variables.session_id === device.session_id
                      }
                      onClick={() => disconnectDevice(device, name)}
                    >
                      {t('account.disconnect')}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
          <div className={FOOTER}>
            <Button
              variant="danger"
              isPending={signOutEverywhere.isPending}
              onClick={() => signOutEverywhere.mutate()}
            >
              <Icon icon={faRightFromBracket} className="size-4" />
              {t('account.signOutEverywhere')}
            </Button>
            <p className="text-sm text-muted-foreground">{t('account.signOutEverywhereHint')}</p>
          </div>
        </Card>
      ) : (
        <Loading error={devices.error} onRetry={() => void devices.refetch()}>
          <DevicesSkeleton />
        </Loading>
      )}
    </section>
  )
}

/** Two devices, which is what most people have: a phone and a computer. */
function DevicesSkeleton() {
  const { t } = useTranslation()
  return (
    <Card className={CARD}>
      <div className={LIST}>
        {[t('account.signOut'), t('account.disconnect')].map((action) => (
          <div key={action} className={ROW}>
            <Skeleton className="size-10" />
            <div className="min-w-0 flex-1">
              <div className="leading-[1.35]">
                <SkeletonLine className="w-32" />
              </div>
              <div className="text-sm">
                <SkeletonLine className="w-24" />
              </div>
            </div>
            <div className="flex h-11 items-center pl-3 text-[15px] font-semibold">
              <SkeletonText>{action}</SkeletonText>
            </div>
          </div>
        ))}
      </div>
      <div className={FOOTER}>
        <Skeleton className="flex h-11 items-center pr-5 pl-11.5 font-semibold">
          <span className="invisible">{t('account.signOutEverywhere')}</span>
        </Skeleton>
        <div className="text-sm">
          <SkeletonText>{t('account.signOutEverywhereHint')}</SkeletonText>
        </div>
      </div>
    </Card>
  )
}
