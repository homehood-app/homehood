import {
  faCalendarDays,
  faChevronDown,
  faClockRotateLeft,
  faHouse,
  faListCheck,
} from '@fortawesome/free-solid-svg-icons'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ComingSoon } from '@/components/ComingSoon'
import { Icon } from '@/components/Icon'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/utils'
import { UserMenu } from './UserMenu'

const ITEM =
  'flex min-h-11 items-center gap-3 rounded-md px-3 text-left text-[15px] font-medium text-sidebar-soft hover:bg-sidebar-active hover:text-sidebar-foreground focus-visible:outline-sidebar-foreground aria-[current=page]:bg-sidebar-active aria-[current=page]:font-semibold aria-[current=page]:text-sidebar-foreground'

/** The brand, the household, the pages and the account in use. */
export function Sidebar({
  className,
  closeButton,
  onNavigate,
}: {
  className?: string
  /** For when it is over the page. */
  closeButton?: ReactNode
  onNavigate?: () => void
}) {
  const { t } = useTranslation()
  return (
    <nav
      aria-label={t('navigation.label')}
      className={cn('flex-col bg-sidebar text-sidebar-foreground', className)}
    >
      <div className="flex h-19 shrink-0 items-center justify-between border-b border-sidebar-line pr-3 pl-5">
        <Logo onSidebar />
        {closeButton}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
        <ComingSoon side="bottom">
          <button
            type="button"
            className="mb-3 flex min-h-14 items-center gap-2.5 rounded-md border border-sidebar-line px-3 py-2 text-left text-[13px] leading-[1.35] hover:bg-sidebar-active focus-visible:outline-sidebar-foreground"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sidebar-foreground text-sidebar">
              <Icon icon={faHouse} className="size-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">
                {t('navigation.household')}
              </span>
              <span className="block truncate">{t('navigation.noHousehold')}</span>
            </span>
            <Icon icon={faChevronDown} className="size-3" />
          </button>
        </ComingSoon>
        <Link to="/" activeOptions={{ exact: true }} onClick={onNavigate} className={ITEM}>
          <Icon icon={faHouse} />
          {t('navigation.home')}
        </Link>
        {(
          [
            ['tasks', faListCheck],
            ['calendar', faCalendarDays],
            ['routines', faClockRotateLeft],
          ] as const
        ).map(([page, icon]) => (
          <ComingSoon key={page} side="bottom">
            <button type="button" className={ITEM}>
              <Icon icon={icon} />
              {t(`navigation.${page}`)}
            </button>
          </ComingSoon>
        ))}
      </div>
      <div className="shrink-0 border-t border-sidebar-line p-3">
        <UserMenu onNavigate={onNavigate} />
      </div>
    </nav>
  )
}
