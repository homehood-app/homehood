import { faXmark } from '@fortawesome/free-solid-svg-icons'
import { Dialog as Primitive } from 'radix-ui'
import type { ComponentProps, FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/utils'
import { Button } from './button'

export const Dialog = Primitive.Root
export const DialogClose = Primitive.Close

/** A window over the page, which keeps the focus until it closes. Inside goes a `DialogForm`. */
export function DialogContent({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-overlay p-4 motion-safe:animate-fade-in min-[400px]:p-6">
        <Primitive.Content
          className={cn(
            'w-full max-w-100 overflow-hidden rounded-xl bg-card text-card-foreground shadow-md outline-none',
            className,
          )}
          {...props}
        />
      </Primitive.Overlay>
    </Primitive.Portal>
  )
}

/** One step of a dialog: its title, a line that explains it, the fields, and the buttons. */
export function DialogForm({
  title,
  description,
  footer,
  onSubmit,
  children,
}: {
  title: string
  description?: string
  footer: ReactNode
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <form noValidate onSubmit={onSubmit}>
      <header className="flex items-center justify-between border-b py-3 pr-3 pl-6">
        <Primitive.Title className="text-[17px] leading-[1.4] font-semibold">
          {title}
        </Primitive.Title>
        <Primitive.Close asChild>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            aria-label={t('common.close')}
          >
            <Icon icon={faXmark} />
          </Button>
        </Primitive.Close>
      </header>
      <div className="flex flex-col gap-4 p-6">
        {description && (
          <Primitive.Description className="text-muted-foreground">
            {description}
          </Primitive.Description>
        )}
        {children}
      </div>
      <footer className="flex flex-wrap justify-end gap-2 border-t bg-background px-6 py-4">
        {footer}
      </footer>
    </form>
  )
}
