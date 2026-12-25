import { useTranslation } from 'react-i18next'
import { useTabTitle } from '@/lib/use-tab-title'
import { Alert } from './ui/alert'
import { Button } from './ui/button'

/** What shows instead of a page that failed because of a mistake in the app. */
export function BrokenPage() {
  const { t } = useTranslation()
  useTabTitle(t('errors.title'))
  return (
    <main className="mx-auto max-w-112 px-6 py-10">
      <Alert variant="error">
        <p>{t('errors.unexpected')}</p>
        <Button variant="alert" className="mt-3" onClick={() => window.location.reload()}>
          {t('common.tryAgain')}
        </Button>
      </Alert>
    </main>
  )
}
