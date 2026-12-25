import { act, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/i18n'
import { anAccount, answer, aSignedIn, fail, late, ok, unreachable } from '@/test/fake-api'
import { GREETING } from '@/test/greeting'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

describe('The home page', () => {
  beforeEach(() => resetDevice())

  it('greets the person and says there is no household yet', async () => {
    answer('GET /account', ok(anAccount()))
    renderApp('/', { signedIn: true })

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
    expect(screen.getByText('Você ainda não tem uma casa aqui')).toBeInTheDocument()
    expect(screen.queryByText('Confirme seu e-mail')).not.toBeInTheDocument()
  })

  it('shows skeletons while it loads, and then the whole greeting at once', async () => {
    const account = late(ok(anAccount()))
    answer('GET /account', account.answer)
    renderApp('/', { signedIn: true })

    const title = await screen.findByRole('heading', { level: 1, name: 'Início' })
    expect(title).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText(/^(Bom dia|Boa tarde|Boa noite)/)).not.toBeInTheDocument()
    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent('Carregando')
    // Whose account it is, on the sidebar.
    expect(screen.getByRole('button', { name: 'Sua conta' })).toHaveAttribute('aria-busy', 'true')
    // The date does not wait for the API.
    expect(screen.getAllByText(/\d+ de \w+/)[0]).toBeInTheDocument()

    account.arrive()

    expect(await screen.findByRole('heading', { name: GREETING })).toBe(title)
    expect(document.querySelector('[aria-busy], .skeleton')).toBeNull()
  })

  it('shows no skeleton when it already knows the account', async () => {
    answer('POST /sessions', ok(aSignedIn()))
    answer('GET /account', late(ok(anAccount())).answer)
    const { user } = renderApp('/sign-in')
    await user.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await user.type(screen.getByLabelText('Senha'), 'uma senha')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
    expect(document.querySelector('.skeleton')).toBeNull()
  })

  it('never shows the layout of the app to somebody who is signed out', async () => {
    let hasShown = false
    const observer = new MutationObserver(() => {
      hasShown ||= document.querySelector('[aria-label="Principal"], .skeleton') !== null
    })
    observer.observe(document.body, { childList: true, subtree: true })
    renderApp('/')

    expect(await screen.findByLabelText('Senha')).toBeInTheDocument()
    observer.disconnect()
    expect(hasShown).toBe(false)
  })

  it('says when it cannot load, keeps the person signed in and tries again', async () => {
    answer('GET /account', unreachable, unreachable, unreachable, ok(anAccount()))
    const { user, address } = renderApp('/', { signedIn: true })

    const tryAgain = await screen.findByRole(
      'button',
      { name: 'Tentar de novo' },
      { timeout: 5000 },
    )
    expect(address()).toBe('/')
    await user.click(tryAgain)

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
  })

  it('asks again when the language changes, so its error is not in the other one', async () => {
    answer(
      'GET /account',
      fail(403, 'forbidden', { message: 'Você não tem permissão.', language: 'pt' }),
      fail(403, 'forbidden', { message: 'You do not have permission.', language: 'en' }),
    )
    renderApp('/', { signedIn: true })
    expect(await screen.findByRole('alert')).toHaveTextContent('Você não tem permissão.')

    await act(() => i18n.changeLanguage('en'))

    expect(await screen.findByText('You do not have permission.')).toBeInTheDocument()
    expect(screen.queryByText('Você não tem permissão.')).not.toBeInTheDocument()
  })

  it('says when a page does not exist', async () => {
    renderApp('/nowhere')

    expect(
      await screen.findByRole('heading', { name: 'Esta página não existe' }),
    ).toBeInTheDocument()
  })
})
