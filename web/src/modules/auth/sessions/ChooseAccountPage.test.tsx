import { act, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { endSession, leaveSession, sessionsOnDevice, startSession } from '@/session/store'
import {
  anAccount,
  anAccountOnDevice,
  answer,
  aSignedIn,
  BRUNO,
  fail,
  late,
  noContent,
  ok,
  OTHER_SESSION_ID,
  requests,
  SESSION_ID,
} from '@/test/fake-api'
import { GREETING } from '@/test/greeting'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

const bruno = aSignedIn(BRUNO, OTHER_SESSION_ID)
const both = [anAccountOnDevice(), anAccountOnDevice(bruno, { hasPin: true })]
const title = () => screen.findByRole('heading', { name: 'Quem vai usar agora?' })

describe('Choosing an account', () => {
  beforeEach(async () => {
    await resetDevice()
    answer('GET /account', ok(anAccount()))
    answer('GET /sessions/on-this-device', ok(both))
    startSession(bruno)
    startSession(aSignedIn())
  })

  it('comes after signing out, while others are signed in', async () => {
    answer('DELETE /sessions/current', noContent)
    answer('GET /sessions/on-this-device', ok([both[1]]))
    const { user, address } = renderApp('/')
    await user.click(await screen.findByRole('button', { name: /^Ana Ribeiro/ }))
    await user.click(await screen.findByRole('menuitem', { name: 'Sair' }))

    expect(await title()).toBeInTheDocument()
    expect(address()).toBe('/choose-account')
    expect(await screen.findByRole('button', { name: /Bruno Lima/ })).toBeInTheDocument()
    expect(screen.queryByText('Ana Ribeiro')).not.toBeInTheDocument()
  })

  it('takes the place of every page while no account is in use, and leads home', async () => {
    leaveSession()
    answer('POST /sessions/{session_id}/refresh', ok(aSignedIn()))
    const { user, address } = renderApp('/account')
    await title()
    expect(address()).toBe('/choose-account')

    await user.click(await screen.findByRole('button', { name: /Ana Ribeiro/ }))

    expect(await screen.findByRole('heading', { name: GREETING })).toBeInTheDocument()
    expect(address()).toBe('/')
    expect(requests.find(({ route }) => route.endsWith('/refresh'))?.path).toContain(SESSION_ID)
  })

  it('takes the place of the page in every tab', async () => {
    renderApp('/')
    await screen.findByRole('heading', { name: GREETING })

    const stored = JSON.parse(localStorage.getItem('homehood.sessions')!)
    localStorage.setItem('homehood.sessions', JSON.stringify({ ...stored, current: null }))
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'homehood.sessions' })))

    expect(screen.queryByRole('heading', { name: GREETING })).not.toBeInTheDocument()
    expect(await title()).toBeInTheDocument()
  })

  it('asks for the PIN when somebody turned one on meanwhile', async () => {
    leaveSession()
    answer('POST /sessions/{session_id}/refresh', fail(403, 'pin_required'))
    const { user } = renderApp('/')
    const row = await screen.findByRole('button', { name: /Ana Ribeiro/ })
    answer(
      'GET /sessions/on-this-device',
      ok([anAccountOnDevice(undefined, { hasPin: true }), both[1]]),
    )

    await user.click(row)

    expect(await screen.findByLabelText('Digite seu PIN')).toHaveFocus()
  })

  it('says which ones have a PIN, and asks for it', async () => {
    endSession(SESSION_ID, { onPurpose: true })
    const { user, address } = renderApp('/')

    const row = await screen.findByRole('button', { name: /Bruno Lima/ })
    expect(row).toHaveAccessibleName(/Pede o PIN/)
    expect(screen.getByRole('button', { name: /Ana Ribeiro/ })).not.toHaveAccessibleName(/PIN/)
    await user.click(row)

    expect(await screen.findByLabelText('Digite seu PIN')).toHaveFocus()
    expect(address()).toBe(`/open-account/${OTHER_SESSION_ID}`)
  })

  it('keeps the place of the accounts while they load', async () => {
    endSession(SESSION_ID, { onPurpose: true })
    const accounts = late(ok(both))
    answer('GET /sessions/on-this-device', accounts.answer)
    renderApp('/')

    await title()
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument()
    accounts.arrive()
    expect(await screen.findAllByRole('listitem')).toHaveLength(2)
  })

  it('leads to signing in when all of them were signed out from afar', async () => {
    endSession(SESSION_ID, { onPurpose: true })
    answer('GET /sessions/on-this-device', ok([]))
    renderApp('/')

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('takes away an account whose session has ended', async () => {
    endSession(SESSION_ID, { onPurpose: true })
    answer('GET /sessions/on-this-device', ok([anAccountOnDevice(bruno)]))
    answer('POST /sessions/{session_id}/refresh', fail(401, 'session_ended'))
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: /Bruno Lima/ }))

    expect(await screen.findByText('Uma explicação da API.')).toBeInTheDocument()
  })
})

describe('Signing in to another account', () => {
  beforeEach(async () => {
    await resetDevice()
    answer('GET /account', ok(BRUNO))
    answer('GET /sessions/on-this-device', ok([anAccountOnDevice()]))
    startSession(aSignedIn())
    leaveSession()
  })

  async function start() {
    const app = renderApp('/')
    await app.user.click(await screen.findByRole('link', { name: 'Entrar com outra conta' }))
    await screen.findByRole('button', { name: 'Entrar' })
    return app
  }

  it('has a way back to the ones of the device, also from signing up', async () => {
    const { user } = await start()

    await user.click(screen.getByRole('link', { name: 'Criar conta' }))
    expect(await screen.findByRole('button', { name: 'Criar conta' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Voltar' }))

    expect(await title()).toBeInTheDocument()
  })

  it('puts the new one in use, and the first one stays signed in', async () => {
    answer('POST /sessions', ok(bruno, 201))
    const { user } = await start()

    await user.type(screen.getByLabelText('E-mail'), BRUNO.email)
    await user.type(screen.getByLabelText('Senha'), 'uma senha')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: /Bruno/ })).toBeInTheDocument()
    expect(sessionsOnDevice().map(({ id }) => id)).toEqual([SESSION_ID, OTHER_SESSION_ID])
  })
})
