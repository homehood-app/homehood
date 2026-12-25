import { useTranslation } from 'react-i18next'
import { PageContent } from '@/layout/PageContent'
import { Breadcrumbs, TopBar } from '@/layout/TopBar'
import { ConnectedDevices } from '@/modules/auth/sessions/ConnectedDevices'

export function AccountPage() {
  const { t } = useTranslation()
  const title = t('account.title')
  return (
    <>
      <TopBar title={title} above={<Breadcrumbs current={title} />} />
      <PageContent>
        <ConnectedDevices />
      </PageContent>
    </>
  )
}
