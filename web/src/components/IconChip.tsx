import type { IconDefinition } from '@fortawesome/free-solid-svg-icons'
import { cn } from '@/lib/utils'
import { Icon } from './Icon'

/** An icon on a soft background. */
export function IconChip({ icon, size = 'md' }: { icon: IconDefinition; size?: 'md' | 'lg' }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center bg-secondary text-primary',
        size === 'lg' ? 'size-16 rounded-xl' : 'size-10 rounded-md',
      )}
    >
      <Icon icon={icon} className={size === 'lg' ? 'size-7' : undefined} />
    </span>
  )
}
