import { faBars, faChevronRight, faXmark } from '@fortawesome/free-solid-svg-icons'
import { Link } from '@tanstack/react-router'
import { useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/Icon'
import { PageTitle } from '@/components/PageTitle'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { useHasSidebar } from '@/lib/use-media-query'
import { Sidebar } from './Sidebar'

/** The top of a page: where it sits, its title, and on the right what can be done there. */
export function TopBar({
  title,
  name,
  isTitleLoading,
  above,
  children,
}: {
  title: string
  /** What the page is called, when the title does not say it. */
  name?: string
  /** The title depends on the API, which did not answer yet. */
  isTitleLoading?: boolean
  /** The line above the title: `Breadcrumbs`, or a text. */
  above: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="flex min-h-19 items-center gap-2 border-b bg-card px-4 py-3 min-[400px]:px-6 md:gap-3 lg:px-8">
      <SidebarButton />
      <div className="min-w-0 flex-auto">
        <div className="truncate text-[13px] leading-[1.4] text-muted-foreground">{above}</div>
        <PageTitle inTopBar name={name} isLoading={isTitleLoading}>
          {title}
        </PageTitle>
      </div>
      {children}
    </header>
  )
}

/** Opens the sidebar over the page, where there is no room for it on the side. */
function SidebarButton() {
  const { t } = useTranslation()
  const hasSidebar = useHasSidebar()
  const [isOpen, setIsOpen] = useState(false)
  const hasNavigated = useRef(false)
  if (hasSidebar && isOpen) setIsOpen(false)

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (open) hasNavigated.current = false
        setIsOpen(open)
      }}
    >
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('navigation.open')}
          className="-ml-3 lg:hidden"
        >
          <Icon icon={faBars} className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        title={t('navigation.label')}
        // The title of the new page takes the focus, not the button that opened this.
        onCloseAutoFocus={(event) => hasNavigated.current && event.preventDefault()}
      >
        <Sidebar
          className="flex h-full"
          onNavigate={() => {
            hasNavigated.current = true
            setIsOpen(false)
          }}
          closeButton={
            <SheetClose asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('navigation.close')}
                className="text-sidebar-foreground hover:bg-sidebar-active hover:text-sidebar-foreground focus-visible:outline-sidebar-foreground"
              >
                <Icon icon={faXmark} />
              </Button>
            </SheetClose>
          }
        />
      </SheetContent>
    </Sheet>
  )
}

/** Where a page sits: under the home page. */
export function Breadcrumbs({ current }: { current: string }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('navigation.breadcrumbs')}>
      <ol className="flex items-center gap-2">
        <li>
          <Link to="/" className="rounded-xs hover:underline">
            {t('navigation.home')}
          </Link>
        </li>
        <li className="flex min-w-0 items-center gap-2" aria-current="page">
          <Icon icon={faChevronRight} className="size-2.25" />
          <span className="truncate">{current}</span>
        </li>
      </ol>
    </nav>
  )
}
