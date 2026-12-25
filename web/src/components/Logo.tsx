import { cn } from '@/lib/utils'
import { LogoIcon } from './LogoIcon'

const SIZES = {
  small: { name: 'text-xl', icon: 'size-6.5' },
  medium: { name: 'text-[22px]', icon: 'size-7' },
  large: { name: 'text-2xl', icon: 'size-8' },
}

/** The brand: the icon and the name. */
export function Logo({
  size = 'small',
  onSidebar = false,
  className,
}: {
  size?: keyof typeof SIZES
  onSidebar?: boolean
  className?: string
}) {
  return (
    // As one image with a name, a screen reader does not read the two tones as two words.
    <span
      role="img"
      aria-label="Homehood"
      className={cn(
        'flex items-center gap-2.5 leading-tight font-bold tracking-[-0.02em]',
        SIZES[size].name,
        className,
      )}
    >
      <LogoIcon onSidebar={onSidebar} className={SIZES[size].icon} />
      <span>
        Home
        <span className={onSidebar ? 'text-sidebar-faint' : 'text-muted-foreground'}>hood</span>
      </span>
    </span>
  )
}
