import { cn } from '@/lib/utils'

const TONES = {
  primary: 'bg-primary-dark text-primary-foreground',
  accent: 'bg-accent-strong text-accent-strong-foreground',
  muted: 'bg-muted text-foreground',
}

/** The first letter of a name. The name itself is always near it, or in a label. */
export function Avatar({
  name,
  size = 'md',
  tone = 'primary',
  onSidebar = false,
  className,
}: {
  name: string
  size?: 'sm' | 'md'
  tone?: keyof typeof TONES
  onSidebar?: boolean
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full font-bold',
        size === 'sm' ? 'size-7 text-xs' : 'size-9 text-[15px]',
        onSidebar ? 'bg-sidebar-foreground text-sidebar' : TONES[tone],
        className,
      )}
    >
      {[...name.trim()][0]?.toLocaleUpperCase()}
    </span>
  )
}
