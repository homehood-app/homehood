import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/api/client'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => ({
  api: { GET: vi.fn() },
}))

describe('The home page', () => {
  beforeEach(() => resetDevice('en'))

  it('says the API is up when the health check passes', async () => {
    vi.mocked(api.GET).mockResolvedValue({ data: { status: 'ok' } } as never)

    renderApp('/')

    expect(await screen.findByText('The API is up.')).toBeInTheDocument()
  })

  it('says the API is not reachable when the request fails', async () => {
    vi.mocked(api.GET).mockRejectedValue(new TypeError('Failed to fetch'))

    renderApp('/')

    expect(await screen.findByText('The API is not reachable.')).toBeInTheDocument()
  })
})
