import { useId } from 'react'
import { cn } from '@/lib/utils'

/*
 * The house is green on light backgrounds and white on dark ones. Each one is a gradient, with its
 * own line on the drawing and its first and last color. They are whole class names, because
 * Tailwind reads them from this file.
 */
const GREEN_LINE = { x1: 0, y1: 16, x2: 0, y2: 82 }
const WHITE_LINE = { x1: 20, y1: 18, x2: 80, y2: 82 }
const COLORS = {
  // Only colors can follow the theme, not the line: the house is drawn twice, and one of them is
  // transparent.
  green: [
    '[stop-color:light-dark(#6b9080,transparent)]',
    '[stop-color:light-dark(#304b42,transparent)]',
  ],
  white: [
    '[stop-color:light-dark(transparent,#ffffff)]',
    '[stop-color:light-dark(transparent,#f7f4ed)]',
  ],
  alwaysWhite: ['[stop-color:#ffffff]', '[stop-color:#f7f4ed]'],
}

/**
 * The icon of the brand: a house with the letter h cut out of it. It is white on the sidebar,
 * which is dark in both themes. The house is also in `public/favicon.svg` and
 * `public/apple-touch-icon.png`: change the three together.
 */
export function LogoIcon({
  onSidebar = false,
  className,
}: {
  onSidebar?: boolean
  className?: string
}) {
  // Ids are shared by the whole page, and the icon can be on it more than once.
  const id = useId()
  const green = `${id}-green`
  const white = `${id}-white`
  const mask = `${id}-mask`
  return (
    <svg viewBox="14 13 72 72" aria-hidden="true" className={cn('shrink-0', className)}>
      {!onSidebar && <Gradient id={green} line={GREEN_LINE} colors={COLORS.green} />}
      <Gradient
        id={white}
        line={WHITE_LINE}
        colors={onSidebar ? COLORS.alwaysWhite : COLORS.white}
      />
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
        <rect width="100" height="100" fill="#fff" />
        <path
          fill="none"
          stroke="#000"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M39 40V92M39 68.5a11.5 11.5 0 0 1 23 0V92"
        />
      </mask>
      <g mask={`url(#${mask})`}>
        {!onSidebar && <House gradient={green} />}
        <House gradient={white} />
      </g>
    </svg>
  )
}

function Gradient({
  id,
  line,
  colors: [first, last],
}: {
  id: string
  line: typeof GREEN_LINE
  colors: string[]
}) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" {...line}>
      <stop className={first} />
      <stop offset="1" className={last} />
    </linearGradient>
  )
}

function House({ gradient }: { gradient: string }) {
  return (
    <g fill={`url(#${gradient})`} stroke={`url(#${gradient})`} strokeLinejoin="round">
      <path strokeWidth="6" d="M50 19 81 45H75V79H25V45H19Z" />
      <path strokeWidth="3" d="M65.5 19H72.5V38H65.5Z" />
    </g>
  )
}
