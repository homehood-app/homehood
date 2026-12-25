import { faArrowLeft } from '@fortawesome/free-solid-svg-icons'
import { Link, type LinkProps } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { Button } from './ui/button'

export function BackLink(props: LinkProps) {
  const { t } = useTranslation()
  return (
    // It moves left so that the arrow, and not the space around it, lines up with the text.
    <Button asChild variant="ghost" size="icon" className="-ml-3">
      <Link aria-label={t('common.back')} {...props}>
        <Icon icon={faArrowLeft} className="size-5" />
      </Link>
    </Button>
  )
}
