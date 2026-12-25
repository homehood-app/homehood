import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  anAccount,
  answer,
  aSignedIn,
  aWaitingSignUp,
  fail,
  ok,
  requests,
  SIGN_UP_ID,
} from '@/test/fake-api'
import { GREETING } from '@/test/greeting'
import { renderApp, resetDevice } from '@/test/render-app'
import { asked, signUp, typeCode } from '@/test/sign-up'

vi.mock('@/api/client', () => import('@/test/fake-api'))

describe('Signing up', () => {
  beforeEach(async () => {
    await resetDevice()
    answer('GET /account', ok(anAccount()))
    answer('POST /sign-up', ok(aWaitingSignUp(), 201))
  })

  it('asks for the code, and then opens the app', async () => {
    answer('POST /sign-up/confirm', ok(aSignedIn(), 201))
    const { user } = renderApp('/sign-up')

    await signUp(user)
    const code = await screen.findByLabelText('Código')
    expect(code).toHaveFocus()
    expect(code).toHaveAccessibleDescription('Enviado para ana@example.com Vale por 15 minutos')
    await typeCode(user, '482913')

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
    expect(asked('POST /sign-up/confirm')).toMatchObject([
      { body: { sign_up_id: SIGN_UP_ID, code: '482913' } },
    ])
  })

  it('opens the app at once where the installation asks for no confirmation', async () => {
    answer('POST /sign-up', ok(aSignedIn(), 201))
    const { user } = renderApp('/sign-up')

    await signUp(user)

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
  })

  it('keeps the page the person wanted, through the code page too', async () => {
    answer('GET /sessions', ok([]))
    answer('POST /sign-up/confirm', ok(aSignedIn(), 201))
    const { user, address } = renderApp('/account')

    await user.click(await screen.findByRole('link', { name: 'Criar conta' }))
    await signUp(user)
    await typeCode(user, '482913')

    expect(await screen.findByRole('heading', { name: 'Sua conta' })).toBeInTheDocument()
    expect(address()).toBe('/account')
  })

  it('says what is wrong with each field, and focuses the first', async () => {
    const { user } = renderApp('/sign-up')

    await signUp(user, { email: 'ana', password: '1234567' })

    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('E-mail inválido')
    expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription(
      'Senha muito curta Pelo menos 8 caracteres',
    )
    expect(screen.getByLabelText('E-mail')).toHaveFocus()
    expect(requests).toEqual([])
  })

  it('shows on the field what only the API could refuse', async () => {
    answer('POST /sign-up', fail(422, 'invalid_request', { fields: ['email'] }))
    const { user } = renderApp('/sign-up')

    await signUp(user)

    const email = screen.getByLabelText('E-mail')
    await waitFor(() => expect(email).toHaveAccessibleDescription('E-mail inválido'))
    expect(email).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('offers to sign in when the address already has an account', async () => {
    answer('POST /sign-up', fail(409, 'email_in_use', { message: 'Esse e-mail já tem uma conta.' }))
    const { user } = renderApp('/sign-up')

    await signUp(user)

    const email = screen.getByLabelText('E-mail')
    await waitFor(() => expect(email).toBeInvalid())
    expect(email).toHaveFocus()
    expect(email).toHaveAccessibleDescription('E-mail já em uso Entrar')
    await user.click(screen.getAllByRole('link', { name: 'Entrar' })[0]!)
    expect(await screen.findByLabelText('Senha')).toBeInTheDocument()
  })

  it('says when the email could not be sent', async () => {
    answer(
      'POST /sign-up',
      fail(503, 'email_not_sent', { message: 'Não conseguimos enviar o e-mail.' }),
    )
    const { user } = renderApp('/sign-up')

    await signUp(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Não conseguimos enviar o e-mail.')
  })
})
