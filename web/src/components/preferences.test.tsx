import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseLanguage } from '@/i18n'
import { answer, fail } from '@/test/fake-api'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

describe('Before signing in', () => {
  beforeEach(() => resetDevice())
  afterEach(() => chooseLanguage('device'))

  it('changes the theme, and keeps it on the device', async () => {
    const { user } = renderApp('/sign-in')

    await user.click(await screen.findByRole('button', { name: 'Tema, Aparelho' }))
    const menu = await screen.findByRole('menu')
    expect(within(menu).getByRole('menuitemradio', { name: 'Aparelho' })).toBeChecked()
    await user.click(within(menu).getByRole('menuitemradio', { name: 'Escuro' }))

    expect(await screen.findByRole('button', { name: 'Tema, Escuro' })).toBeInTheDocument()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('homehood.theme')).toBe('dark')
  })

  it('does not leave an error of the API in the other language', async () => {
    answer(
      'POST /sessions',
      fail(401, 'wrong_credentials', { message: 'A senha está errada.', language: 'pt' }),
      fail(401, 'wrong_credentials', { message: 'The password is wrong.', language: 'en' }),
    )
    const { user } = renderApp('/sign-in')
    await user.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await user.type(screen.getByLabelText('Senha'), 'uma senha')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('A senha está errada.')

    await user.click(screen.getByRole('button', { name: 'Idioma, Português' }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'English' }))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The password is wrong.')
  })
})
