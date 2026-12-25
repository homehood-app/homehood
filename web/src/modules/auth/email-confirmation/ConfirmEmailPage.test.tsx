import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { anAccount, answer, fail, ok } from '@/test/fake-api'
import { GREETING } from '@/test/greeting'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

const unconfirmed = anAccount({ needs_email_confirmation: true })
const sent = { email: 'ana@example.com', code_expires_at: new Date().toISOString() }

describe('Confirming the address of an account', () => {
  beforeEach(() => resetDevice())

  it('confirms an email later, and stops showing the notice', async () => {
    answer('GET /account', ok(unconfirmed))
    answer('POST /account/email-confirmation/code', ok(sent))
    answer('POST /account/email-confirmation', ok(anAccount()))
    const { user, address } = renderApp('/', { signedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Receber o código' }))
    const code = await screen.findByLabelText('Código')
    expect(address()).toBe('/account/confirm-email')
    // How a person changes the address of an account is not specified yet.
    expect(screen.queryByRole('button', { name: 'Corrigir o e-mail' })).not.toBeInTheDocument()
    await user.type(code, '482913')
    await user.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
    expect(screen.queryByText('Confirme seu e-mail')).not.toBeInTheDocument()
  })

  it('drops the notice when the address was confirmed on another device', async () => {
    answer('GET /account', ok(unconfirmed), ok(anAccount()))
    answer('POST /account/email-confirmation/code', fail(409, 'email_already_confirmed'))
    const { user } = renderApp('/', { signedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Receber o código' }))

    await waitFor(() => expect(screen.queryByText('Confirme seu e-mail')).not.toBeInTheDocument())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('goes back home from a code page that asked for no code', async () => {
    answer('GET /account', ok(unconfirmed))
    const { address } = renderApp('/account/confirm-email', { signedIn: true })

    expect(await screen.findByText('Confirme seu e-mail')).toBeInTheDocument()
    expect(address()).toBe('/')
  })
})
