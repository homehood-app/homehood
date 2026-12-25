import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseLanguage } from '@/i18n'
import { aDevice, anAccount, answer, late, ok } from '@/test/fake-api'
import { GREETING } from '@/test/greeting'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

describe('The title of the tab', () => {
  beforeEach(async () => {
    await resetDevice()
    answer('GET /account', ok(anAccount()))
    answer('GET /sessions', ok([aDevice()]))
  })
  afterEach(() => chooseLanguage('device'))

  it.each([
    ['/sign-in', false, 'Entrar'],
    ['/sign-up', false, 'Crie sua conta'],
    ['/', true, 'Início'],
    ['/account', true, 'Sua conta'],
    ['/nowhere', false, 'Esta página não existe'],
  ])('names the page at %s', async (address, signedIn, name) => {
    renderApp(address, { signedIn })

    await screen.findByRole('heading', { level: 1 })
    expect(document.title).toBe(`${name} · Homehood`)
  })

  it('does not wait for the account, and follows the language', async () => {
    const account = late(ok(anAccount()))
    answer('GET /account', account.answer)
    renderApp('/', { signedIn: true })

    await screen.findByRole('heading', { level: 1, name: 'Início' })
    expect(document.title).toBe('Início · Homehood')
    account.arrive()
    await screen.findByRole('heading', { name: GREETING })
    expect(document.title).toBe('Início · Homehood')

    chooseLanguage('en')
    await waitFor(() => expect(document.title).toBe('Home · Homehood'))
  })
})
