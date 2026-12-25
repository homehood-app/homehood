import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { currentSession } from '@/session/store'
import {
  aDevice,
  anAccount,
  answer,
  fail,
  late,
  noContent,
  ok,
  requests,
  unreachable,
} from '@/test/fake-api'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

const PHONE_ID = '01a2a854-0000-7000-8000-000000000009'
const phone = aDevice({
  session_id: PHONE_ID,
  user_agent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',
  last_used_at: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  is_current: false,
})

/** The rows of the list, which come after its title. */
async function findDevices() {
  await screen.findByRole('button', { name: 'Sair deste aparelho' })
  const section = screen.getByRole('heading', { name: 'Aparelhos conectados' }).closest('section')
  return within(section!).getAllByRole('listitem')
}

describe('The connected devices', () => {
  beforeEach(async () => {
    await resetDevice()
    answer('GET /account', ok(anAccount()))
    answer('GET /sessions', ok([aDevice(), phone]))
  })

  it('shows where the account is signed in', async () => {
    renderApp('/account', { signedIn: true })

    const [here, there] = await findDevices()
    expect(within(here!).getByText('Chrome no Linux')).toBeInTheDocument()
    expect(within(here!).getByText('Este aparelho')).toBeInTheDocument()
    expect(within(there!).getByText('Safari no iPhone')).toBeInTheDocument()
    expect(within(there!).getByText('Usado há 2 horas')).toBeInTheDocument()
  })

  it('shows skeletons while it loads', async () => {
    const devices = late(ok([aDevice(), phone]))
    answer('GET /sessions', devices.answer)
    renderApp('/account', { signedIn: true })

    const title = await screen.findByRole('heading', { name: 'Aparelhos conectados' })
    const section = within(title.closest('section')!)
    expect(section.getByText('Carregando…')).toHaveClass('sr-only')
    expect(title.closest('section')!.querySelector('.skeleton')).not.toBeNull()
    expect(section.queryByRole('button')).not.toBeInTheDocument()

    devices.arrive()

    expect(await findDevices()).toHaveLength(2)
    expect(title.closest('section')!.querySelector('.skeleton')).toBeNull()
  })

  it('signs out, and does not bring the next person to this page', async () => {
    answer('DELETE /sessions/current', noContent)
    const { user, address } = renderApp('/account', { signedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Sair deste aparelho' }))

    expect(
      await screen.findByRole('heading', { name: /Que bom ter você de volta/ }),
    ).toBeInTheDocument()
    expect(address()).toBe('/sign-in')
    expect(currentSession()).toBeUndefined()
  })

  it('does not pretend to sign out when Homehood cannot be reached', async () => {
    answer('DELETE /sessions/current', unreachable)
    const { user } = renderApp('/account', { signedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Sair deste aparelho' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Não conseguimos falar com')
    expect(currentSession()).toBeDefined()
  })

  it('disconnects another device', async () => {
    answer('DELETE /sessions/{session_id}', noContent)
    answer('GET /sessions', ok([aDevice(), phone]), ok([aDevice()]))
    const { user } = renderApp('/account', { signedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Desconectar: Safari no iPhone' }))

    expect(
      await screen.findByText('Pronto. Safari no iPhone não entra mais na sua conta.'),
    ).toBeInTheDocument()
    expect(await findDevices()).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Aparelhos conectados' })).toHaveFocus()
    expect(requests.map(({ path }) => path)).toContain(`/sessions/${PHONE_ID}`)
    expect(currentSession()).toBeDefined()
  })

  it('is happy when the other device was already signed out', async () => {
    answer('DELETE /sessions/{session_id}', fail(404, 'device_not_found'))
    answer('GET /sessions', ok([aDevice(), phone]), ok([aDevice()]))
    const { user } = renderApp('/account', { signedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Desconectar: Safari no iPhone' }))

    await waitFor(async () => expect(await findDevices()).toHaveLength(1))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('signs out of every device', async () => {
    answer('DELETE /sessions', noContent)
    const { user, address } = renderApp('/account', { signedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Sair de todos' }))

    await waitFor(() => expect(address()).toBe('/sign-in'))
    expect(currentSession()).toBeUndefined()
    expect(requests.map(({ route }) => route)).toContain('DELETE /sessions')
  })

  it('stays signed in when it cannot sign out of every device', async () => {
    answer('DELETE /sessions', unreachable)
    const { user } = renderApp('/account', { signedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Sair de todos' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Não conseguimos falar com')
    expect(currentSession()).toBeDefined()
  })
})
