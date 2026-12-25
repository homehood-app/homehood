import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/api/client'

type ApiStatus = 'checking' | 'up' | 'down'

export function HomePage() {
  const { t } = useTranslation()
  const [status, setStatus] = useState<ApiStatus>('checking')

  useEffect(() => {
    api
      .GET('/health')
      .then(({ data }) => setStatus(data?.status === 'ok' ? 'up' : 'down'))
      .catch(() => setStatus('down'))
  }, [])

  return (
    <main>
      <h1>Homehood</h1>
      <p role="status">{t(`home.${status}`)}</p>
    </main>
  )
}
