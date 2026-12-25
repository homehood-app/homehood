import type { IconDefinition } from '@fortawesome/free-solid-svg-icons'
import { cn } from '@/lib/utils'

/** A Font Awesome icon. It is decoration: the words next to it, or an aria-label, say it all. */
export function Icon({ icon, className }: { icon: IconDefinition; className?: string }) {
  const [width, height, , , path] = icon.icon
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn('size-4.5 shrink-0', className)}
      aria-hidden="true"
    >
      <path fill="currentColor" d={Array.isArray(path) ? path.join(' ') : path} />
    </svg>
  )
}
