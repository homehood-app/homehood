import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { onTestFinished } from 'vitest'
import { createApp } from '@/app'
import { i18n, type Language } from '@/i18n'
import { waitingAccount } from '@/modules/auth/email-confirmation/waiting-account'
import { waitingSignUp } from '@/modules/auth/sign-up/waiting-sign-up'
import { endSession, startSession } from '@/session/store'
import { chooseTheme } from '@/theme/theme'
import { aSignedIn, resetFakeApi, SESSION_ID } from './fake-api'

/** Leaves the device as new: signed out, following its own theme, and in Portuguese. */
export async function resetDevice(language: Language = 'pt-BR') {
  resetFakeApi()
  // The store also remembers in memory, so it has to see the empty device.
  startSession(aSignedIn())
  localStorage.setItem('homehood.sessions', '{"sessions":[],"current":null}')
  endSession(SESSION_ID, { onPurpose: false })
  waitingSignUp.clear()
  waitingAccount.clear()
  chooseTheme('device')
  localStorage.clear()
  sessionStorage.clear()
  await i18n.changeLanguage(language)
}

/** Says that somebody was using the device a moment ago, so an account with a PIN is still open. */
export function justUsed() {
  localStorage.setItem('homehood.last-use', String(Date.now()))
}

/** Opens the whole app at an address, as a person would. */
export function renderApp(address: string, { signedIn }: { signedIn?: boolean } = {}) {
  if (signedIn) startSession(aSignedIn())
  const { app, router, stop } = createApp(createMemoryHistory({ initialEntries: [address] }))
  onTestFinished(stop)
  render(app)
  return { user: userEvent.setup(), router, address: () => router.state.location.href }
}
