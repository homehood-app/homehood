import { faBell, faHouse, faMagnifyingGlass, faPlus } from '@fortawesome/free-solid-svg-icons'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ComingSoon } from '@/components/ComingSoon'
import { Icon } from '@/components/Icon'
import { IconChip } from '@/components/IconChip'
import { Loading } from '@/components/Loading'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { PageContent } from '@/layout/PageContent'
import { TopBar } from '@/layout/TopBar'
import { useNow } from '@/lib/use-now'
import { accountQuery } from '@/modules/accounts/queries'
import { ConfirmEmailNotice } from '@/modules/auth/email-confirmation/ConfirmEmailNotice'
import { SharedDeviceNotice } from '@/modules/auth/pin-setup/SharedDeviceNotice'
import { describeToday, greetingAt } from './greeting'

export function HomePage() {
  const { t, i18n } = useTranslation()
  const now = useNow()
  const { data: account, isPending, error, refetch } = useQuery(accountQuery)
  const greeting = t(`home.greetings.${greetingAt(now)}`)
  const title = account
    ? t('home.greeting', { greeting, name: account.name.trim().split(/\s+/)[0] })
    : greeting

  return (
    <>
      <TopBar
        // The whole greeting comes at once, never the name after the rest.
        title={title}
        name={t('navigation.home')}
        isTitleLoading={isPending}
        above={
          <p className="truncate">
            <span className="xl:hidden">
              {describeToday(now, i18n.language, { withYear: false })}
            </span>
            <span className="hidden xl:inline">
              {describeToday(now, i18n.language, { withYear: true })}
            </span>
          </p>
        }
      >
        <Actions />
      </TopBar>
      <PageContent>
        {account ? (
          <>
            {account.needs_email_confirmation && <ConfirmEmailNotice email={account.email} />}
            <SharedDeviceNotice />
            <Card className="flex flex-col items-center gap-3 py-10 text-center">
              <IconChip icon={faHouse} size="lg" />
              <h2 className="text-xl font-semibold">{t('home.emptyTitle')}</h2>
              <p className="max-w-[34ch] text-balance text-muted-foreground">
                {t('home.emptyText')}
              </p>
            </Card>
          </>
        ) : (
          <Loading error={error} onRetry={() => void refetch()}>
            <Card className="flex flex-col items-center gap-3 py-10">
              <Skeleton className="size-16 rounded-xl" />
              <div className="text-center text-xl font-semibold text-balance">
                <SkeletonText>{t('home.emptyTitle')}</SkeletonText>
              </div>
              <div className="max-w-[34ch] text-center text-balance">
                <SkeletonText>{t('home.emptyText')}</SkeletonText>
              </div>
            </Card>
          </Loading>
        )}
      </PageContent>
    </>
  )
}

/** On phones they are icons, and the search waits for a little more room than most have. */
function Actions() {
  const { t } = useTranslation()
  return (
    <>
      <ComingSoon side="bottom">
        <button
          type="button"
          aria-label={t('home.search')}
          className="hidden h-11 w-11 shrink-0 items-center justify-center gap-3 rounded-md text-[15px] text-muted-foreground hover:bg-accent min-[480px]:flex md:w-auto md:min-w-37.5 md:shrink-99 md:basis-65 md:justify-start md:border md:bg-background md:px-3.5 md:outline-transparent md:hover:bg-background md:focus-visible:border-ring md:focus-visible:inset-ring-1 md:focus-visible:inset-ring-ring"
        >
          <Icon icon={faMagnifyingGlass} className="size-4.5 md:size-4" />
          <span className="hidden truncate text-soft-foreground md:inline">{t('home.search')}</span>
        </button>
      </ComingSoon>
      <ComingSoon side="bottom">
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('home.notifications')}
          className="text-muted-foreground md:border md:border-border"
        >
          <Icon icon={faBell} />
        </Button>
      </ComingSoon>
      <ComingSoon side="bottom">
        <Button aria-label={t('home.newTask')} className="max-md:w-11 max-md:px-0">
          <Icon icon={faPlus} className="size-4 md:size-3.5" />
          <span className="hidden md:inline">{t('home.newTask')}</span>
        </Button>
      </ComingSoon>
    </>
  )
}
