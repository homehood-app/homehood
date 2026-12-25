import { act, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { currentSession, endSession, openSession, startSession } from '@/session/store'
import {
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
import { justUsed, renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

const protectedAna = aSignedIn(undefined, undefined, 'key')
const bodies = (route: string) =>
  requests.filter((request) => request.route === route).map(({ body }) => body)
const menuButton = () => screen.findByRole('button', { name: /^Ana Ribeiro/ })
const dialog = (name: string) => screen.findByRole('dialog', { name })
const isClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

beforeEach(async () => {
  await resetDevice()
  justUsed()
  answer('GET /account', ok(anAccount()))
  answer('GET /sessions/on-this-device', ok([anAccountOnDevice()]))
  answer('POST /sessions/current/activity', noContent)
})

async function openRow() {
  const app = renderApp('/')
  await app.user.click(await menuButton())
  const row = await screen.findByRole('menuitem', { name: /^PIN deste aparelho/ })
  return { ...app, row }
}

describe('Creating a PIN', () => {
  beforeEach(() => startSession(aSignedIn()))

  it('asks for it twice, and the account stays open', async () => {
    answer('POST /sessions/current/pin', ok(protectedAna, 201))
    const { user, row } = await openRow()
    expect(row).toHaveTextContent('Desligado')
    await user.click(row)

    expect(
      within(await dialog('Criar um PIN')).getByLabelText('Criar um PIN', { selector: 'input' }),
    ).toHaveFocus()
    await user.keyboard('1234{Enter}')
    expect(
      within(await dialog('Repita o PIN')).getByLabelText('Repita o PIN', { selector: 'input' }),
    ).toHaveFocus()
    await user.keyboard('1234')
    await user.click(screen.getByRole('button', { name: 'Ligar o PIN' }))

    await isClosed()
    expect(bodies('POST /sessions/current/pin')).toEqual([{ pin: '1234' }])
    expect(openSession()?.hasPin).toBe(true)
    expect(await menuButton()).toHaveFocus()
  })

  it('does not take two that are different, nor one that is incomplete', async () => {
    const { user, row } = await openRow()
    await user.click(row)
    await dialog('Criar um PIN')

    await user.keyboard('12{Enter}')
    expect(screen.getByText('Digite os 4 números')).toBeInTheDocument()
    await user.keyboard('34{Enter}')
    await dialog('Repita o PIN')
    await user.keyboard('4321{Enter}')

    expect(screen.getByText('Os PINs não são iguais')).toBeInTheDocument()
    expect(screen.getByLabelText('Repita o PIN', { selector: 'input' })).toHaveValue('')
    expect(screen.getByLabelText('Repita o PIN', { selector: 'input' })).toHaveFocus()
    expect(bodies('POST /sessions/current/pin')).toEqual([])
  })

  it('goes back with empty boxes', async () => {
    const { user, row } = await openRow()
    await user.click(row)
    await dialog('Criar um PIN')
    await user.keyboard('1234{Enter}')
    await dialog('Repita o PIN')

    await user.click(screen.getByRole('button', { name: 'Voltar' }))

    await dialog('Criar um PIN')
    expect(screen.getByLabelText('Criar um PIN', { selector: 'input' })).toHaveValue('')
    expect(screen.getByLabelText('Criar um PIN', { selector: 'input' })).toHaveFocus()
  })

  it('says when the API cannot be reached', async () => {
    answer('POST /sessions/current/pin', unreachable)
    const { user, row } = await openRow()
    await user.click(row)
    await dialog('Criar um PIN')
    await user.keyboard('1234{Enter}')
    await dialog('Repita o PIN')
    await user.keyboard('1234{Enter}')

    expect(await screen.findByText(/Não conseguimos falar com o Homehood/)).toBeInTheDocument()
    expect(currentSession()?.hasPin).toBe(false)
  })
})

describe('A PIN that is on', () => {
  beforeEach(() => {
    startSession(protectedAna)
    answer('GET /sessions/on-this-device', ok([anAccountOnDevice(protectedAna, { hasPin: true })]))
  })

  async function choose(name: string) {
    const { user, row } = await openRow()
    expect(row).toHaveTextContent('Ligado')
    row.focus()
    await user.keyboard('{ArrowRight}')
    await user.click(await screen.findByRole('menuitem', { name }))
    await dialog(name)
    return user
  }

  it('changes with the current one', async () => {
    answer('POST /sessions/{session_id}/open', fail(400, 'wrong_pin'), ok(protectedAna))
    answer('PUT /sessions/current/pin', noContent)
    const user = await choose('Trocar o PIN')
    expect(screen.getByLabelText('PIN atual')).toHaveFocus()

    await user.keyboard('9999{Enter}')
    expect(await screen.findByText('PIN incorreto')).toBeInTheDocument()
    expect(screen.getByLabelText('PIN atual')).toHaveValue('')
    await user.keyboard('1234{Enter}')
    await dialog('Criar um PIN')
    await user.keyboard('5678{Enter}')
    await dialog('Repita o PIN')
    await user.keyboard('5678')
    await user.click(screen.getByRole('button', { name: 'Trocar o PIN' }))

    await isClosed()
    expect(bodies('PUT /sessions/current/pin')).toEqual([{ pin: '1234', new_pin: '5678' }])
  })

  it('changes with the password, when the PIN was wrong too many times', async () => {
    answer('POST /sessions/{session_id}/open', fail(400, 'pin_blocked'), ok(protectedAna))
    answer('PUT /sessions/current/pin', noContent)
    const user = await choose('Trocar o PIN')

    await user.keyboard('9999{Enter}')
    expect(await screen.findByText('PIN bloqueado depois de 5 erros.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Usar o PIN' })).not.toBeInTheDocument()
    await user.keyboard('uma senha{Enter}')
    await dialog('Criar um PIN')
    await user.keyboard('5678{Enter}')
    await dialog('Repita o PIN')
    await user.keyboard('5678{Enter}')

    await isClosed()
    expect(bodies('PUT /sessions/current/pin')).toEqual([
      { password: 'uma senha', new_pin: '5678' },
    ])
  })

  it('turns off with the PIN, and nothing asks for it anymore', async () => {
    answer('POST /sessions/current/pin/turn-off', noContent)
    const user = await choose('Desligar o PIN')
    expect(screen.getByText('Sua conta vai abrir direto neste aparelho.')).toBeInTheDocument()

    await user.keyboard('1234{Enter}')

    await isClosed()
    expect(bodies('POST /sessions/current/pin/turn-off')).toEqual([{ pin: '1234' }])
    expect(openSession()?.hasPin).toBe(false)
    expect(await menuButton()).toHaveFocus()
  })

  it('turns off with the password, by choice or after too many wrong PINs', async () => {
    answer(
      'POST /sessions/current/pin/turn-off',
      fail(400, 'pin_blocked'),
      fail(400, 'wrong_password'),
      noContent,
    )
    const user = await choose('Desligar o PIN')
    await user.click(screen.getByRole('button', { name: 'Usar a senha' }))
    expect(screen.queryByText(/PIN bloqueado/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Usar o PIN' }))

    await user.keyboard('9999{Enter}')
    expect(await screen.findByText('PIN bloqueado depois de 5 erros.')).toBeInTheDocument()
    await user.keyboard('outra{Enter}')
    expect(await screen.findByText('Senha incorreta')).toBeInTheDocument()
    expect(openSession()?.hasPin).toBe(true)
    await user.clear(screen.getByLabelText('Senha'))
    await user.keyboard('uma senha{Enter}')

    await isClosed()
    expect(openSession()?.hasPin).toBe(false)
  })
})

describe('A device with more than one account', () => {
  const NOTICE = 'Este aparelho tem mais de uma conta'

  beforeEach(() => {
    startSession(aSignedIn(BRUNO, OTHER_SESSION_ID))
    startSession(aSignedIn())
  })

  it('recommends a PIN, and creating one is enough', async () => {
    answer('POST /sessions/current/pin', ok(protectedAna, 201))
    const { user } = renderApp('/')
    expect(await screen.findByText(NOTICE)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Criar um PIN' }))
    await dialog('Criar um PIN')
    await user.keyboard('1234{Enter}')
    await dialog('Repita o PIN')
    await user.keyboard('1234{Enter}')

    await isClosed()
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
    // The button that opened it is gone.
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('gives the focus back to the button of whoever gives up', async () => {
    const { user } = renderApp('/')
    await user.click(await screen.findByRole('button', { name: 'Criar um PIN' }))
    await dialog('Criar um PIN')

    await user.keyboard('{Escape}')

    await isClosed()
    expect(screen.getByRole('button', { name: 'Criar um PIN' })).toHaveFocus()
  })

  it('does not recommend it again to who refused, on this device', async () => {
    const { user } = renderApp('/')
    await user.click(await screen.findByRole('button', { name: 'Agora não' }))

    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()

    // Signing out and in again changes nothing. The other account still has to be told.
    act(() => endSession(SESSION_ID, { onPurpose: true }))
    act(() => startSession(aSignedIn(undefined, '01a2a854-0000-7000-8000-000000000009')))
    await menuButton()
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
    answer('GET /account', ok(BRUNO))
    act(() => startSession(aSignedIn(BRUNO, OTHER_SESSION_ID)))
    expect(await screen.findByText(NOTICE)).toBeInTheDocument()
  })

  it('comes after the notice about the email', async () => {
    answer('GET /account', ok(anAccount({ needs_email_confirmation: true })))
    renderApp('/')

    const email = await screen.findByText('Confirme seu e-mail')
    const pin = screen.getByText(NOTICE)
    expect(email.compareDocumentPosition(pin)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('has nothing to recommend to who has a PIN', async () => {
    startSession(protectedAna)
    renderApp('/')

    await menuButton()
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
  })
})
