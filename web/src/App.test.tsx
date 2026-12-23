import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { api } from './api/client'

vi.mock('./api/client', () => ({
  api: { GET: vi.fn() },
}))

describe('App', () => {
  it('says the API is up when the health check passes', async () => {
    vi.mocked(api.GET).mockResolvedValue({ data: { status: 'ok' } } as never)

    render(<App />)

    expect(await screen.findByText('The API is up.')).toBeInTheDocument()
  })

  it('says the API is not reachable when the request fails', async () => {
    vi.mocked(api.GET).mockRejectedValue(new TypeError('Failed to fetch'))

    render(<App />)

    expect(await screen.findByText('The API is not reachable.')).toBeInTheDocument()
  })
})
