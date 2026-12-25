import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { AuthIllustration } from './AuthIllustration'
import { DRAWING } from './drawing'
import { ExampleTask } from './ExampleTask'
import { Logo } from './Logo'

/** One unit of the drawing on the screen, which shrinks to fit the panel. */
const UNIT = `calc(min(100cqw, 100cqh * ${DRAWING.width / DRAWING.height}) / ${DRAWING.width})`

/**
 * The left side of the pages before signing in, on computers: the brand, what Homehood is for,
 * and the window with a few tasks around it. In a panel too short for everything the tasks go
 * first, and then the sentence. The window is always whole.
 */
export function WelcomePanel({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <aside className={cn('[container-type:size]', className)}>
      <AuthIllustration className="absolute inset-0" />
      <div aria-hidden="true" style={{ '--unit': UNIT } as CSSProperties}>
        <Anchored top={246} right={192}>
          <ExampleTask task="plants" />
        </Anchored>
        {/* Between the sun and the plant, which in short panels needs those 10 px. */}
        <Anchored top={334} left={480} className="right-3 -mt-2.5">
          <ExampleTask task="trash" />
        </Anchored>
        <Anchored top={614} right={319}>
          <ExampleTask task="laundry" />
        </Anchored>
      </div>
      <div className="relative px-12 pt-10">
        <Logo size="large" />
        <p className="mt-10 hidden max-w-130 text-4xl leading-[1.15] font-bold tracking-[-0.025em] text-balance [@container(min-height:600px)]:block">
          {t('welcome.sentence')}
        </p>
      </div>
    </aside>
  )
}

/**
 * `top`, `left` and `right` are points of the drawing, so the card stays on the same part of the
 * window at every size. When it would leave the panel it moves inwards instead: the empty item
 * beside it, which holds it in place, is the one that shrinks.
 */
function Anchored({
  top,
  left,
  right,
  className,
  children,
}: {
  top: number
  className?: string
  children: ReactNode
} & ({ left: number; right?: never } | { right: number; left?: never })) {
  const center = DRAWING.width / 2
  const fromCenter = left === undefined ? center - right : left - center
  const space = (
    <div
      style={{ flexBasis: `calc(50cqw - 1rem + ${fromCenter} * var(--unit))` }}
      className="min-w-0"
    />
  )
  return (
    <div
      style={{ top: `calc(100cqh - ${DRAWING.bottom - top} * var(--unit))` }}
      className={cn(
        'pointer-events-none absolute inset-x-4 hidden [@container(min-height:620px)]:flex',
        left === undefined && 'justify-end',
        className,
      )}
    >
      {left !== undefined && space}
      {children}
      {left === undefined && space}
    </div>
  )
}
