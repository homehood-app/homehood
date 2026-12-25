import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseLanguage, i18n } from '@/i18n'
import { currentSession, startSession } from '@/session/store'
import {
  aDevice,
  anAccount,
  anAccountOnDevice,
  answer,
  aSignedIn,
  BRUNO,
  noContent,
  ok,
  OTHER_SESSION_ID,
  requests,
  SESSION_ID,
  unreachable,
} from '@/test/fake-api'
import { GREETING } from '@/test/greeting'
import { justUsed, renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

async function openMenu() {
  const { user, address } = renderApp('/', { signedIn: true })
  await user.click(await screen.findByRole('button', { name: /^Ana Ribeiro/ }))
  return { user, address, menu: await screen.findByRole('menu') }
}

describe('The user menu', () => {
  beforeEach(async () => {
    await resetDevice()
    answer('GET /account', ok(anAccount()))
    answer('GET /sessions/on-this-device', ok([anAccountOnDevice()]))
  })
  afterEach(() => chooseLanguage('device'))

  it('says which account is in use', async () => {
    const { menu } = await openMenu()

    expect(within(menu).getByText('Ana Ribeiro')).toBeInTheDocument()
    expect(within(menu).getByText('ana@example.com')).toBeInTheDocument()
  })

  it('leaves the account to switch, with no way back but picking it again', async () => {
    const bruno = aSignedIn(BRUNO, OTHER_SESSION_ID)
    startSession(bruno)
    answer('GET /sessions/on-this-device', ok([anAccountOnDevice(), anAccountOnDevice(bruno)]))
    answer('POST /sessions/{session_id}/refresh', ok(aSignedIn()))
    const { user, address, menu } = await openMenu()
    expect(within(menu).queryByText('Bruno Lima')).not.toBeInTheDocument()

    await user.click(within(menu).getByRole('menuitem', { name: 'Trocar de conta' }))

    expect(await screen.findByRole('heading', { name: 'Quem vai usar agora?' })).toHaveFocus()
    expect(address()).toBe('/choose-account')
    expect(currentSession()).toBeUndefined()
    expect(screen.queryByRole('link', { name: 'Voltar' })).not.toBeInTheDocument()
    // It has no PIN, so there is nothing to close.
    expect(requests.map(({ route }) => route)).not.toContain('POST /sessions/{session_id}/close')

    await user.click(await screen.findByRole('button', { name: /Ana Ribeiro/ }))
    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
  })

  it('closes in the API the account that is left, when it has a PIN', async () => {
    startSession(aSignedIn(undefined, undefined, 'key'))
    justUsed()
    answer('GET /sessions/on-this-device', ok([anAccountOnDevice(undefined, { hasPin: true })]))
    answer('POST /sessions/{session_id}/close', noContent)
    answer('POST /sessions/current/activity', noContent)
    const { user } = renderApp('/account')
    answer('GET /sessions', ok([aDevice()]))
    await user.click(await screen.findByRole('button', { name: /^Ana Ribeiro/ }))
    await user.click(await screen.findByRole('menuitem', { name: 'Trocar de conta' }))

    // The only account of the device is there too, and asks for its PIN.
    await user.click(await screen.findByRole('button', { name: /Ana Ribeiro.*Pede o PIN/ }))
    expect(await screen.findByLabelText('Digite seu PIN')).toHaveFocus()
    expect(requests.find(({ route }) => route.endsWith('/close'))?.path).toBe(
      `/sessions/${SESSION_ID}/close`,
    )
  })

  it('leads to Your account, whose title takes the focus', async () => {
    answer('GET /sessions', ok([aDevice()]))
    const { user, address, menu } = await openMenu()

    await user.click(within(menu).getByRole('menuitem', { name: 'Configurações da conta' }))

    const title = await screen.findByRole('heading', { name: 'Sua conta' })
    expect(address()).toBe('/account')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(title).toHaveFocus()
  })

  it('says the theme in use, changes it, and keeps it on the device', async () => {
    const { user, menu } = await openMenu()
    const row = within(menu).getByRole('menuitem', { name: /^Tema/ })
    expect(row).toHaveTextContent('Aparelho')

    row.focus()
    await user.keyboard('{ArrowRight}')
    expect(await screen.findByRole('menuitemradio', { name: 'Aparelho' })).toBeChecked()
    await user.keyboard('{End}{Enter}')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('homehood.theme')).toBe('dark')

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: /^Ana Ribeiro/ }))
    const newRow = await screen.findByRole('menuitem', { name: /^Tema/ })
    expect(newRow).toHaveTextContent('Escuro')
    newRow.focus()
    await user.keyboard('{ArrowRight}')
    expect(await screen.findByRole('menuitemradio', { name: 'Escuro' })).toBeChecked()
    await user.keyboard('{Home}{Enter}')
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(localStorage.getItem('homehood.theme')).toBeNull()
  })

  it('changes the language, and keeps it on the device', async () => {
    const { user, menu } = await openMenu()

    within(menu)
      .getByRole('menuitem', { name: /^Idioma/ })
      .focus()
    await user.keyboard('{ArrowRight}')
    expect(await screen.findByRole('menuitemradio', { name: 'Português' })).toBeInTheDocument()
    await user.keyboard('{End}{Enter}')

    expect(await screen.findByRole('link', { name: 'Home' })).toBeInTheDocument()
    expect(i18n.language).toBe('en')
    expect(localStorage.getItem('homehood.language')).toBe('en')
  })

  it('signs out', async () => {
    answer('DELETE /sessions/current', noContent)
    const { user, address, menu } = await openMenu()

    await user.click(within(menu).getByRole('menuitem', { name: 'Sair' }))

    await waitFor(() => expect(address()).toBe('/sign-in'))
    expect(currentSession()).toBeUndefined()
  })

  it('says when it could not sign out', async () => {
    answer('DELETE /sessions/current', unreachable)
    const { user, menu } = await openMenu()

    await user.click(within(menu).getByRole('menuitem', { name: 'Sair' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Não conseguimos falar com')
    expect(currentSession()).toBeDefined()
    expect(screen.getByRole('heading', { name: GREETING })).toBeInTheDocument()
  })
})
