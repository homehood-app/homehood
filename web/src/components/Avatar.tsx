import { cn } from '@/lib/utils'
import type { AvatarTone } from './avatar-tones'

const TONES: Record<AvatarTone, string> = {
  primary: 'bg-primary-dark text-primary-foreground',
  accent: 'bg-accent-strong text-accent-strong-foreground',
  muted: 'bg-muted text-foreground',
}
const SIZES = { sm: 'size-7 text-xs', md: 'size-9 text-[15px]', lg: 'size-18 text-[28px]' }

/** The first letter of a name. The name itself is always near it, or in a label. */
export function Avatar({
  name,
  size = 'md',
  tone = 'primary',
  onSidebar = false,
  className,
}: {
  name: string
  size?: keyof typeof SIZES
  tone?: AvatarTone
  onSidebar?: boolean
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full font-bold',
        SIZES[size],
        onSidebar ? 'bg-sidebar-foreground text-sidebar' : TONES[tone],
        className,
      )}
    >
      {[...name.trim()][0]?.toLocaleUpperCase()}
    </span>
  )
}
