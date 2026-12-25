import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { onTestFinished } from 'vitest'
import { createApp } from '@/app'
import { chooseTheme } from '@/theme/theme'

/** Leaves the device as new: following its own theme. */
export function resetDevice() {
  chooseTheme('device')
  localStorage.clear()
  sessionStorage.clear()
}

/** Opens the whole app at an address, as a person would. */
export function renderApp(address: string) {
  const { app, router, stop } = createApp(createMemoryHistory({ initialEntries: [address] }))
  onTestFinished(stop)
  render(app)
  return { user: userEvent.setup(), router, address: () => router.state.location.href }
}
