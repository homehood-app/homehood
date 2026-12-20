import { useEffect, useState } from 'react'
import { api } from './api/client'

type ApiStatus = 'checking' | 'up' | 'down'

const statusText: Record<ApiStatus, string> = {
  checking: 'Checking the API…',
  up: 'The API is up.',
  down: 'The API is not reachable.',
}

function App() {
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
      <p role="status">{statusText[status]}</p>
    </main>
  )
}

export default App
