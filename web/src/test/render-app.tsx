import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { onTestFinished } from 'vitest'
import { createApp } from '@/app'
import { i18n, type Language } from '@/i18n'
import { chooseTheme } from '@/theme/theme'

/** Leaves the device as new: following its own theme, and in Portuguese. */
export async function resetDevice(language: Language = 'pt-BR') {
  chooseTheme('device')
  localStorage.clear()
  sessionStorage.clear()
  await i18n.changeLanguage(language)
}

/** Opens the whole app at an address, as a person would. */
export function renderApp(address: string) {
  const { app, router, stop } = createApp(createMemoryHistory({ initialEntries: [address] }))
  onTestFinished(stop)
  render(app)
  return { user: userEvent.setup(), router, address: () => router.state.location.href }
}
