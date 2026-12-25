import { useState, type ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

/**
 * A button whose part of the product does not exist yet. It looks as it will, and says "Coming
 * soon" when somebody points at it, gets to it with the keyboard or presses it. When its part
 * is ready, take this away from around the button.
 */
export function ComingSoon({
  children,
  side,
}: {
  children: ReactElement
  side?: 'right' | 'bottom'
}) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Tooltip open={isOpen} onOpenChange={setIsOpen}>
      <TooltipTrigger
        asChild
        aria-disabled
        onClick={(event) => {
          // A tooltip closes when its button is pressed, and on phones there is no other way in.
          event.preventDefault()
          setIsOpen(true)
        }}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>{t('common.comingSoon')}</TooltipContent>
    </Tooltip>
  )
}
