import { useTranslation } from 'react-i18next'
import { PageTitle } from './PageTitle'
import { TextLink } from './TextLink'

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <main className="mx-auto flex max-w-112 flex-col gap-5 px-6 py-10">
      <PageTitle>{t('notFound.title')}</PageTitle>
      <p className="text-muted-foreground">{t('notFound.text')}</p>
      <TextLink to="/" className="self-start">
        {t('notFound.home')}
      </TextLink>
    </main>
  )
}
