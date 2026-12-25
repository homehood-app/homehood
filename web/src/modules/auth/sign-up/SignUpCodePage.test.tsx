import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answer, aWaitingSignUp, fail, ok, SIGN_UP_ID, unreachable } from '@/test/fake-api'
import { renderApp, resetDevice } from '@/test/render-app'
import { asked, signUp, typeCode } from '@/test/sign-up'

vi.mock('@/api/client', () => import('@/test/fake-api'))

describe('The code of a sign-up', () => {
  async function openCodePage() {
    const opened = renderApp('/sign-up')
    await signUp(opened.user)
    await screen.findByLabelText('Código')
    return opened
  }

  beforeEach(async () => {
    await resetDevice()
    answer('POST /sign-up', ok(aWaitingSignUp(), 201))
  })

  it('goes on after a reload, and never stores the password', async () => {
    await openCodePage()
    const stored = JSON.stringify([{ ...localStorage }, { ...sessionStorage }])
    expect(stored).toContain(SIGN_UP_ID)
    expect(stored).not.toContain('uma senha')

    document.body.replaceChildren()
    renderApp('/sign-up/code')

    expect(await screen.findByText('ana@example.com')).toBeInTheDocument()
  })

  it('is only for somebody who is signing up', async () => {
    const { address } = renderApp('/sign-up/code')

    expect(await screen.findByRole('heading', { name: 'Crie sua conta' })).toBeInTheDocument()
    expect(address()).toBe('/sign-up')
  })

  it.each([' 482 913 ', '482-913'])('takes the code however it was copied: %s', async (copied) => {
    const { user } = await openCodePage()

    await user.click(screen.getByLabelText('Código'))
    await user.paste(copied)

    expect(screen.getByLabelText('Código')).toHaveValue('482913')
  })

  it('takes only numbers, and waits for the person to confirm', async () => {
    const { user } = await openCodePage()

    await user.type(screen.getByLabelText('Código'), '4a8 2913')

    expect(screen.getByLabelText('Código')).toHaveValue('482913')
    expect(asked('POST /sign-up/confirm')).toEqual([])
  })

  it('asks for the 6 numbers before sending', async () => {
    const { user } = await openCodePage()

    await typeCode(user, '4829')

    await waitFor(() => expect(screen.getByLabelText('Código')).toBeInvalid())
    expect(screen.getByLabelText('Código')).toHaveAccessibleDescription(/Digite os 6 números/)
    expect(asked('POST /sign-up/confirm')).toEqual([])
  })

  it('keeps the code when Homehood cannot be reached', async () => {
    answer('POST /sign-up/confirm', unreachable)
    const { user } = await openCodePage()

    await typeCode(user, '482913')

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByLabelText('Código')).toHaveValue('482913')
  })

  it('says when the code is wrong or expired, and sends another', async () => {
    answer(
      'POST /sign-up/confirm',
      fail(400, 'wrong_or_expired_code', { message: 'O código está errado ou não vale mais.' }),
    )
    answer('POST /sign-up/code', ok(aWaitingSignUp()))
    const { user } = await openCodePage()

    await typeCode(user, '000000')
    expect(await screen.findByRole('alert')).toHaveTextContent('está errado ou não vale mais')
    expect(screen.getByLabelText('Código')).toHaveValue('')
    expect(screen.getByLabelText('Código')).toHaveFocus()
    expect(screen.getByLabelText('Código')).toBeInvalid()
    await user.click(screen.getByRole('button', { name: 'Enviar outro código' }))

    expect(await screen.findByText(/Enviamos outro código/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Código')).toHaveValue('')
    expect(screen.getByLabelText('Código')).toHaveFocus()
    expect(asked('POST /sign-up/code')).toMatchObject([{ body: { sign_up_id: SIGN_UP_ID } }])
  })

  it('sends the code to a corrected address, without asking for the password again', async () => {
    answer('POST /sign-up/code', ok(aWaitingSignUp('ana.ribeiro@example.com')))
    const { user } = await openCodePage()

    await user.click(screen.getByRole('button', { name: 'Corrigir o e-mail' }))
    const email = await screen.findByLabelText('E-mail')
    expect(email).toHaveValue('ana@example.com')
    await user.clear(email)
    await user.type(email, 'ana.ribeiro@example.com')
    await user.click(screen.getByRole('button', { name: 'Enviar o código' }))

    expect(await screen.findByLabelText('Código')).toBeInTheDocument()
    expect(screen.getByText('ana.ribeiro@example.com')).toBeInTheDocument()
    expect(asked('POST /sign-up/code')).toMatchObject([
      { body: { sign_up_id: SIGN_UP_ID, email: 'ana.ribeiro@example.com' } },
    ])
  })

  it('offers to sign in when somebody else confirmed the address first', async () => {
    answer(
      'POST /sign-up/confirm',
      fail(409, 'email_in_use', { message: 'Esse e-mail já tem uma conta.' }),
    )
    const { user } = await openCodePage()

    await typeCode(user, '482913')

    expect(await screen.findByRole('alert')).toHaveTextContent('Esse e-mail já tem uma conta.')
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/sign-in')
  })

  it('starts again when the sign-up is too old, without asking for everything', async () => {
    answer('POST /sign-up/confirm', fail(404, 'sign_up_not_found'))
    const { user } = await openCodePage()

    await typeCode(user, '482913')
    await user.click(await screen.findByRole('link', { name: 'Criar conta' }))

    expect(await screen.findByLabelText('Nome')).toHaveValue('Ana Ribeiro')
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@example.com')
    expect(screen.getByLabelText('Senha')).toHaveValue('')
  })
})
