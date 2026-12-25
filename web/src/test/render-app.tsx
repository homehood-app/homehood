import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { onTestFinished } from 'vitest'
import { createApp } from '@/app'
import { i18n, type Language } from '@/i18n'
import { waitingAccount } from '@/modules/auth/email-confirmation/waiting-account'
import { waitingSignUp } from '@/modules/auth/sign-up/waiting-sign-up'
import { currentSession, endSession, startSession } from '@/session/store'
import { chooseTheme } from '@/theme/theme'
import { aSignedIn, resetFakeApi } from './fake-api'

/** Leaves the device as new: signed out, following its own theme, and in Portuguese. */
export async function resetDevice(language: Language = 'pt-BR') {
  resetFakeApi()
  const session = currentSession()
  if (session) endSession(session.id, { onPurpose: false })
  waitingSignUp.clear()
  waitingAccount.clear()
  chooseTheme('device')
  localStorage.clear()
  sessionStorage.clear()
  await i18n.changeLanguage(language)
}

/** Opens the whole app at an address, as a person would. */
export function renderApp(address: string, { signedIn }: { signedIn?: boolean } = {}) {
  if (signedIn) startSession(aSignedIn())
  const { app, router, stop } = createApp(createMemoryHistory({ initialEntries: [address] }))
  onTestFinished(stop)
  render(app)
  return { user: userEvent.setup(), router, address: () => router.state.location.href }
}
