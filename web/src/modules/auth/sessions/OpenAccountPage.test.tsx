import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { currentSession, openSession, requirePin, startSession } from '@/session/store'
import {
  aDevice,
  anAccount,
  anAccountOnDevice,
  answer,
  aSignedIn,
  BRUNO,
  fail,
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

const ana = aSignedIn(undefined, undefined, 'key')
const pinBoxes = () => screen.findByLabelText('Digite seu PIN')
const openings = () => requests.filter(({ route }) => route === 'POST /sessions/{session_id}/open')

describe('Opening an account with a PIN', () => {
  beforeEach(async () => {
    await resetDevice()
    answer('GET /account', ok(anAccount()))
    answer('GET /sessions', ok([aDevice()]))
    answer('POST /sessions/{session_id}/close', noContent)
    answer('POST /sessions/current/activity', noContent)
    answer(
      'GET /sessions/on-this-device',
      ok([
        anAccountOnDevice(ana, { hasPin: true }),
        anAccountOnDevice(aSignedIn(BRUNO, OTHER_SESSION_ID)),
      ]),
    )
    startSession(aSignedIn(BRUNO, OTHER_SESSION_ID))
    startSession(ana)
    requirePin(SESSION_ID)
  })

  it('takes the place of the app, and leads back to the same page', async () => {
    answer('POST /sessions/{session_id}/open', ok(ana))
    const { user, address } = renderApp('/account')

    expect(await pinBoxes()).toHaveFocus()
    expect(await screen.findByText('Ana Ribeiro')).toBeInTheDocument()
    expect(document.title).toBe('Digite seu PIN · Homehood')
    // The fourth number sends it.
    await user.keyboard('1234')

    expect(await screen.findByRole('heading', { name: 'Sua conta' })).toBeInTheDocument()
    expect(address()).toBe('/account')
    expect(openings()).toMatchObject([{ body: { pin: '1234' } }])
  })

  it('shows nothing of the account when it closes', async () => {
    startSession(ana)
    justUsed()
    renderApp('/')
    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()

    act(() => requirePin(SESSION_ID))

    // At once, and not only when the router leaves the page.
    expect(screen.queryByRole('heading', { name: GREETING })).not.toBeInTheDocument()
    expect(await pinBoxes()).toHaveFocus()
  })

  it('empties the boxes after a wrong PIN, and the person types again', async () => {
    answer('POST /sessions/{session_id}/open', fail(400, 'wrong_pin'), ok(ana))
    const { user } = renderApp('/')
    const boxes = await pinBoxes()

    await user.keyboard('9999')

    expect(await screen.findByText('PIN incorreto')).toBeInTheDocument()
    expect(boxes).toHaveValue('')
    expect(boxes).toHaveFocus()
    expect(boxes).toBeInvalid()
    expect(boxes).toHaveAccessibleDescription('PIN incorreto')

    await user.keyboard('1')
    expect(screen.queryByText('PIN incorreto')).not.toBeInTheDocument()
    await user.keyboard('234')
    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
  })

  it('takes the password for whoever prefers it, and goes back to the PIN', async () => {
    answer('POST /sessions/{session_id}/open', fail(400, 'wrong_password'), ok(ana))
    const { user } = renderApp('/')
    await user.click(await screen.findByRole('button', { name: 'Usar a senha' }))

    expect(screen.getByLabelText('Senha')).toHaveFocus()
    expect(document.title).toBe('Digite sua senha · Homehood')
    expect(screen.queryByText(/PIN bloqueado/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Usar o PIN' }))
    expect(await pinBoxes()).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Usar a senha' }))
    await user.keyboard('outra senha{Enter}')
    expect(await screen.findByText('Senha incorreta')).toBeInTheDocument()
    await user.clear(screen.getByLabelText('Senha'))
    await user.type(screen.getByLabelText('Senha'), 'uma senha')
    await user.click(screen.getByRole('button', { name: 'Abrir a conta' }))

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
    expect(openings().at(-1)).toMatchObject({ body: { password: 'uma senha' } })
  })

  it('takes only the password after too many wrong PINs, and says why', async () => {
    answer('POST /sessions/{session_id}/open', fail(400, 'pin_blocked'))
    const { user } = renderApp('/')
    await pinBoxes()

    await user.keyboard('9999')

    const password = await screen.findByLabelText('Senha')
    expect(password).toHaveFocus()
    expect(password).toHaveAccessibleDescription('PIN bloqueado depois de 5 erros.')
    expect(screen.queryByRole('button', { name: 'Usar o PIN' })).not.toBeInTheDocument()
  })

  it('says when the API cannot be reached, and keeps the account', async () => {
    answer('POST /sessions/{session_id}/open', unreachable)
    const { user } = renderApp('/')
    await pinBoxes()

    await user.keyboard('1234')

    expect(await screen.findByText(/Não conseguimos falar com o Homehood/)).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Digite seu PIN')).toHaveValue(''))
    expect(currentSession()?.id).toBe(SESSION_ID)
  })

  it('leads to the other accounts, and one without a PIN opens at once, at home', async () => {
    answer('POST /sessions/{session_id}/refresh', ok(aSignedIn(BRUNO, OTHER_SESSION_ID)))
    answer('GET /account', ok(BRUNO))
    const { user, address } = renderApp('/account')
    await user.click(await screen.findByRole('button', { name: 'Trocar de conta' }))
    expect(currentSession()).toBeUndefined()

    await user.click(await screen.findByRole('button', { name: /Bruno Lima/ }))

    expect(await screen.findByRole('heading', { name: /Bruno/ })).toBeInTheDocument()
    // Not where the other person was.
    expect(address()).toBe('/')
    expect(openSession()?.id).toBe(OTHER_SESSION_ID)
  })

  it('leads to the other accounts when this one was signed out from afar', async () => {
    answer('POST /sessions/{session_id}/open', fail(401, 'session_ended'))
    const { user } = renderApp('/')
    await pinBoxes()

    await user.keyboard('1234')

    expect(await screen.findByRole('heading', { name: 'Quem vai usar agora?' })).toBeInTheDocument()
  })
})
