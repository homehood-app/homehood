import {
  faChevronRight,
  faChevronUp,
  faGear,
  faLanguage,
  faLock,
  faRightLeft,
  faRightFromBracket,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar } from '@/components/Avatar'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Icon } from '@/components/Icon'
import { LanguageOptions, ThemeOptions } from '@/components/preferences'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LANGUAGE_NAMES, type Language } from '@/i18n'
import { Skeleton, SkeletonLine } from '@/components/ui/skeleton'
import { useHasSidebar } from '@/lib/use-media-query'
import { accountQuery } from '@/modules/accounts/queries'
import { PinDialog, type PinAction } from '@/modules/auth/pin-setup/PinDialog'
import { leaveAccount } from '@/modules/auth/sessions/close-account'
import { useSignOut } from '@/modules/auth/sessions/queries'
import { useOpenSession } from '@/session/store'
import { THEME_ICONS } from '@/theme/icons'
import { useTheme } from '@/theme/theme'

/** The account in use, on the sidebar. It opens the menu with what belongs to the person. */
export function UserMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const { data: account, isPending } = useQuery(accountQuery)
  const signOut = useSignOut()
  const hasPin = useOpenSession()?.hasPin ?? false
  const [pinAction, setPinAction] = useState<PinAction>()
  const button = useRef<HTMLButtonElement>(null)
  const hasSidebar = useHasSidebar()
  const hasNavigated = useRef(false)

  return (
    <>
      {signOut.error && (
        <div className="mb-3">
          <ErrorAlert error={signOut.error} />
        </div>
      )}
      <DropdownMenu
        modal={false}
        onOpenChange={(isOpen) => {
          if (isOpen) hasNavigated.current = false
        }}
      >
        <DropdownMenuTrigger
          ref={button}
          aria-busy={isPending || undefined}
          className="flex min-h-14 w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] leading-[1.35] hover:bg-sidebar-active focus-visible:outline-sidebar-foreground data-[state=open]:bg-sidebar-active"
        >
          {isPending ? (
            <>
              <span className="sr-only">{t('account.title')}</span>
              <Skeleton className="size-9 rounded-full bg-sidebar-line" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px]">
                  <SkeletonLine className="w-24 bg-sidebar-line" />
                </span>
                <SkeletonLine className="w-36 bg-sidebar-line" />
              </span>
            </>
          ) : (
            <>
              <Avatar name={account?.name ?? ''} onSidebar />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">
                  {account?.name ?? t('account.title')}
                </span>
                <span className="block truncate">{account?.email}</span>
              </span>
            </>
          )}
          {/* It points to where the menu opens. */}
          <Icon icon={hasSidebar ? faChevronRight : faChevronUp} className="size-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          // Beside the sidebar. When the sidebar is over the page, there is room only above.
          side={hasSidebar ? 'right' : 'top'}
          align={hasSidebar ? 'end' : 'start'}
          sideOffset={hasSidebar ? 20 : 8}
          className="slide-from-behind w-88"
          // The title of the new page takes the focus, not the button that opened this.
          onCloseAutoFocus={(event) => hasNavigated.current && event.preventDefault()}
        >
          {isPending && (
            <div className="flex min-h-11 items-center gap-3 px-3 py-1.5" aria-busy="true">
              <Skeleton className="size-7 rounded-full" />
              <div className="min-w-0 flex-1">
                <SkeletonLine className="w-28" />
                <div className="text-[13px]">
                  <SkeletonLine className="w-40" />
                </div>
              </div>
            </div>
          )}
          {account && (
            <div className="flex min-h-11 items-center gap-3 px-3 py-1.5">
              <Avatar name={account.name} size="sm" />
              <span className="min-w-0 flex-1 wrap-anywhere">
                <span className="block font-medium">{account.name}</span>
                <span className="block text-[13px] text-muted-foreground">{account.email}</span>
              </span>
            </div>
          )}
          <DropdownMenuItem onSelect={leaveAccount}>
            <ItemIcon icon={faRightLeft} />
            {t('openAccount.switch')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link
              to="/account"
              onClick={() => {
                hasNavigated.current = true
                onNavigate?.()
              }}
            >
              <ItemIcon icon={faGear} />
              {t('userMenu.settings')}
            </Link>
          </DropdownMenuItem>
          {hasPin ? (
            <SettingMenu icon={faLock} label={t('userMenu.pin')} current={t('userMenu.pinOn')}>
              <DropdownMenuItem onSelect={() => setPinAction('change')}>
                {t('pin.change')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setPinAction('turn-off')}>
                {t('pin.turnOff')}
              </DropdownMenuItem>
            </SettingMenu>
          ) : (
            <DropdownMenuItem onSelect={() => setPinAction('create')}>
              <SettingRow icon={faLock} label={t('userMenu.pin')} current={t('userMenu.pinOff')} />
            </DropdownMenuItem>
          )}
          <SettingMenu
            icon={faLanguage}
            label={t('preferences.language')}
            current={LANGUAGE_NAMES[i18n.language as Language]}
          >
            <LanguageOptions />
          </SettingMenu>
          <SettingMenu
            icon={THEME_ICONS[theme]}
            label={t('preferences.theme')}
            current={t(`preferences.themes.${theme}`)}
          >
            <ThemeOptions />
          </SettingMenu>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => signOut.mutate()}>
            <ItemIcon icon={faRightFromBracket} />
            {t('account.signOut')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PinDialog
        action={pinAction}
        onClose={() => setPinAction(undefined)}
        // The row of the menu that opened it is gone.
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          button.current?.focus()
        }}
      />
    </>
  )
}

/** In a column as wide as the avatar, so that the texts of the menu line up. */
function ItemIcon({ icon }: { icon: IconDefinition }) {
  return (
    <span className="grid w-7 shrink-0 place-items-center text-muted-foreground">
      <Icon icon={icon} className="size-4" />
    </span>
  )
}

/** A setting with its current choice. */
function SettingRow({
  icon,
  label,
  current,
}: {
  icon: IconDefinition
  label: string
  current: string
}) {
  return (
    <>
      <ItemIcon icon={icon} />
      <span className="flex-1">{label}</span>
      <span className="font-normal text-muted-foreground">{current}</span>
      <Icon icon={faChevronRight} className="size-3 text-muted-foreground" />
    </>
  )
}

/** A setting that opens the list of what it can be. */
function SettingMenu({
  children,
  ...setting
}: ComponentProps<typeof SettingRow> & { children: ReactNode }) {
  const hasSidebar = useHasSidebar()
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <SettingRow {...setting} />
      </DropdownMenuSubTrigger>
      {/* On a phone there is no room beside the menu, so it goes over it. */}
      <DropdownMenuSubContent className="w-50" sideOffset={hasSidebar ? 12 : -200}>
        {children}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
