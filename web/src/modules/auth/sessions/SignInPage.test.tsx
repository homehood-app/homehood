import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  aDevice,
  anAccount,
  answer,
  aSignedIn,
  fail,
  ok,
  requests,
  unreachable,
} from '@/test/fake-api'
import { GREETING } from '@/test/greeting'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

type User = ReturnType<typeof renderApp>['user']

async function signIn(user: User, { email = 'ana@example.com', password = 'uma senha' } = {}) {
  await user.type(await screen.findByLabelText('E-mail'), email)
  await user.type(screen.getByLabelText('Senha'), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('Signing in', () => {
  beforeEach(async () => {
    await resetDevice()
    answer('GET /account', ok(anAccount()))
    answer('GET /sessions', ok([aDevice()]))
  })

  it('opens the home page', async () => {
    answer('POST /sessions', ok(aSignedIn(), 201))
    const { user, address } = renderApp('/')

    await signIn(user)

    expect(await screen.findByRole('heading', { name: GREETING })).toHaveFocus()
    expect(address()).toBe('/')
    expect(document.title).toBe('Início · Homehood')
    expect(requests[0]).toMatchObject({
      route: 'POST /sessions',
      body: { email: 'ana@example.com', password: 'uma senha' },
    })
  })

  it('leads to the page the person wanted', async () => {
    answer('POST /sessions', ok(aSignedIn(), 201))
    const { user, address } = renderApp('/account')
    await screen.findByRole('heading', { name: /Que bom ter você de volta/ })
    expect(address()).toBe('/sign-in?redirect=%2Faccount')

    await signIn(user)

    expect(await screen.findByRole('heading', { name: 'Sua conta' })).toBeInTheDocument()
    expect(address()).toBe('/account')
  })

  it.each(['https://example.com', '//example.com', '/\\example.com', '/%09/example.com'])(
    'never leads to another site: %s',
    async (redirect) => {
      answer('POST /sessions', ok(aSignedIn(), 201))
      const { user, address } = renderApp(`/sign-in?redirect=${redirect}`)

      await signIn(user)

      await waitFor(() => expect(address()).not.toContain('sign-in'))
      expect(new URL(address(), window.location.origin).origin).toBe(window.location.origin)
    },
  )

  it('shows what the API explains, and keeps what the person typed', async () => {
    const message = 'O e-mail ou a senha está errado.'
    answer('POST /sessions', fail(401, 'wrong_credentials', { message }))
    const { user } = renderApp('/sign-in')

    await signIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@example.com')
  })

  it('says when Homehood cannot be reached, and lets the person try again', async () => {
    answer('POST /sessions', unreachable, ok(aSignedIn(), 201))
    const { user } = renderApp('/sign-in')

    await signIn(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Não conseguimos falar com')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
  })

  it('asks for what is missing before sending, and focuses it', async () => {
    const { user } = renderApp('/sign-in')

    await user.type(await screen.findByLabelText('Senha'), 'uma senha')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    const email = screen.getByLabelText('E-mail')
    await waitFor(() => expect(email).toHaveFocus())
    expect(email).toBeInvalid()
    expect(email).toHaveAccessibleDescription('Digite seu e-mail')
    expect(requests).toEqual([])
  })

  it('shows and hides the password', async () => {
    const { user } = renderApp('/sign-in')
    const password = await screen.findByLabelText('Senha')
    expect(password).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Mostrar a senha' }))
    expect(password).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Esconder a senha' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('sends once, however many times the button is pressed', async () => {
    let arrive = () => {}
    const arrived = new Promise<void>((resolve) => (arrive = resolve))
    answer('POST /sessions', async () => {
      await arrived
      return ok(aSignedIn(), 201)
    })
    const { user } = renderApp('/sign-in')

    await signIn(user)
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    arrive()

    await screen.findByRole('heading', { name: GREETING })
    expect(requests.filter(({ route }) => route === 'POST /sessions')).toHaveLength(1)
  })

  it('is not for somebody who is already signed in', async () => {
    const { address } = renderApp('/sign-in', { signedIn: true })

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
    expect(address()).toBe('/')
  })
})
