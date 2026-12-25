import { DropdownMenu as Menu } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const PANEL =
  'z-50 max-w-[calc(100vw-32px)] overflow-y-auto rounded-lg border bg-popover p-2 text-[15px] leading-[1.35] text-popover-foreground shadow-md max-h-(--radix-dropdown-menu-content-available-height) motion-safe:animate-fade-in motion-safe:[animation-duration:0.12s]'
const ROW =
  'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-sm px-3 py-1.5 text-left font-medium data-highlighted:bg-accent data-[state=open]:bg-accent focus-visible:-outline-offset-1'

export const DropdownMenu = Menu.Root
export const DropdownMenuTrigger = Menu.Trigger
export const DropdownMenuRadioGroup = Menu.RadioGroup
export const DropdownMenuItemIndicator = Menu.ItemIndicator
export const DropdownMenuSub = Menu.Sub

export function DropdownMenuContent({ className, ...props }: ComponentProps<typeof Menu.Content>) {
  return (
    <Menu.Portal>
      <Menu.Content
        sideOffset={8}
        collisionPadding={8}
        className={cn(PANEL, className)}
        {...props}
      />
    </Menu.Portal>
  )
}

export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof Menu.Item>) {
  return <Menu.Item className={cn(ROW, className)} {...props} />
}

export function DropdownMenuRadioItem({
  className,
  ...props
}: ComponentProps<typeof Menu.RadioItem>) {
  return <Menu.RadioItem className={cn(ROW, className)} {...props} />
}

export function DropdownMenuSubTrigger({
  className,
  ...props
}: ComponentProps<typeof Menu.SubTrigger>) {
  return <Menu.SubTrigger className={cn(ROW, className)} {...props} />
}

export function DropdownMenuSubContent({
  className,
  ...props
}: ComponentProps<typeof Menu.SubContent>) {
  return (
    <Menu.Portal>
      <Menu.SubContent collisionPadding={8} className={cn(PANEL, className)} {...props} />
    </Menu.Portal>
  )
}

export function DropdownMenuSeparator() {
  return <Menu.Separator className="mx-3 my-2 h-px bg-border" />
}
