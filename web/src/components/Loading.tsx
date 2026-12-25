import { useEffect, useEffectEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { isInAnotherLanguage } from '@/lib/errors'
import { ErrorAlert } from './ErrorAlert'
import { Button } from './ui/button'

/**
 * What stands in for content that is not there yet: its skeleton, in `children`, or why it did
 * not come. The skeleton is only for the eyes, so a screen reader hears that it is loading.
 */
export function Loading({
  error,
  onRetry,
  children,
}: {
  error: unknown
  onRetry: () => void
  children: ReactNode
}) {
  const { t, i18n } = useTranslation()
  const isOld = isInAnotherLanguage(error, i18n.language)
  const retry = useEffectEvent(onRetry)
  useEffect(() => {
    // The person changed the language, and there is nothing to show but this error.
    if (isOld) retry()
  }, [isOld])

  if (!error || isOld) {
    return (
      <div aria-busy="true">
        <p role="status" className="sr-only">
          {t('common.loading')}
        </p>
        {children}
      </div>
    )
  }
  return (
    <ErrorAlert error={error}>
      <Button variant="alert" onClick={onRetry}>
        {t('common.tryAgain')}
      </Button>
    </ErrorAlert>
  )
}
