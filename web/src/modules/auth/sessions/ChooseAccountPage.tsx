import { faChevronRight, faLock, faPlus } from '@fortawesome/free-solid-svg-icons'
import { useQuery } from '@tanstack/react-query'
import { Link, Navigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Avatar } from '@/components/Avatar'
import { toneAt } from '@/components/avatar-tones'
import { ErrorAlert } from '@/components/ErrorAlert'
import { GuestPage } from '@/components/GuestPage'
import { Icon } from '@/components/Icon'
import { Loading } from '@/components/Loading'
import { PageTitle } from '@/components/PageTitle'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton, SkeletonLine } from '@/components/ui/skeleton'
import { useSessionsOnDevice } from '@/session/store'
import { accountsOnDeviceQuery } from './queries'
import { useChooseAccount } from './use-choose-account'

// Shared with the skeleton, so that nothing moves when the accounts come.
const ROW =
  'flex min-h-16 w-full items-center gap-3 rounded-md px-3 py-2 text-left min-[400px]:px-4'
const NAME = 'text-[15px] leading-[1.35] font-medium'
const EMAIL = 'text-[13px] leading-[1.35] text-muted-foreground'

/** Where a person says which account of this device to use, while none is in use. */
export function ChooseAccountPage() {
  const { t } = useTranslation()
  const accounts = useQuery(accountsOnDeviceQuery)
  const { choose, choosing, error } = useChooseAccount()

  // They were signed out from another device.
  if (accounts.data?.length === 0) return <Navigate to="/sign-in" replace />

  return (
    <GuestPage>
      <PageTitle>{t('chooseAccount.title')}</PageTitle>
      <ErrorAlert error={error} />
      {accounts.data ? (
        <Card className="p-2">
          <ul>
            {accounts.data.map((account, index) => (
              <li key={account.session_id}>
                <button
                  type="button"
                  aria-disabled={choosing === account.session_id || undefined}
                  onClick={() => choose(account)}
                  className={`${ROW} hover:bg-accent focus-visible:-outline-offset-1 aria-disabled:cursor-progress aria-disabled:opacity-70`}
                >
                  <Avatar name={account.name} tone={toneAt(index)} />
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    <span className={`block ${NAME}`}>{account.name}</span>
                    <span className={`block ${EMAIL}`}>{account.email}</span>
                  </span>
                  {account.has_pin && (
                    <>
                      <span className="sr-only">{t('chooseAccount.hasPin')}</span>
                      <Icon icon={faLock} className="size-3.5 text-muted-foreground" />
                    </>
                  )}
                  <Icon icon={faChevronRight} className="size-3 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Loading error={accounts.error} onRetry={() => void accounts.refetch()}>
          <AccountsSkeleton />
        </Loading>
      )}
      <Button asChild variant="outline" size="lg">
        <Link to="/sign-in">
          <Icon icon={faPlus} className="size-4" />
          {t('chooseAccount.another')}
        </Link>
      </Button>
    </GuestPage>
  )
}

/** As many as the device remembers. */
function AccountsSkeleton() {
  const sessions = useSessionsOnDevice()
  return (
    <Card className="p-2">
      {sessions.map(({ id }) => (
        <div key={id} className={ROW}>
          <Skeleton className="size-9 rounded-full" />
          <div className="min-w-0 flex-1">
            <div className={NAME}>
              <SkeletonLine className="w-28" />
            </div>
            <div className={EMAIL}>
              <SkeletonLine className="w-40" />
            </div>
          </div>
        </div>
      ))}
    </Card>
  )
}
