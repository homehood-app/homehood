import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aDevice, anAccount, answer, ok } from '@/test/fake-api'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

describe('The layout', () => {
  beforeEach(async () => {
    await resetDevice()
    answer('GET /account', ok(anAccount()))
    answer('GET /sessions', ok([aDevice()]))
  })
  afterEach(() => vi.restoreAllMocks())

  it('marks the page the person is on', async () => {
    const { user } = renderApp('/account', { signedIn: true })
    const sidebar = await screen.findByRole('navigation', { name: 'Principal' })
    const home = within(sidebar).getByRole('link', { name: 'Início' })
    expect(home).not.toHaveAttribute('aria-current')

    await user.click(home)

    await waitFor(() => expect(home).toHaveAttribute('aria-current', 'page'))
  })

  it.each(['Tarefas', 'Agenda', 'Rotinas', 'Buscar tarefas', 'Notificações', 'Nova tarefa'])(
    'says that this comes later: %s',
    async (name) => {
      const { user, address } = renderApp('/', { signedIn: true })
      const button = await screen.findByRole('button', { name })
      expect(button).toHaveAttribute('aria-disabled', 'true')

      await user.click(button)

      expect(await screen.findByRole('tooltip')).toHaveTextContent('Em breve')
      expect(address()).toBe('/')
    },
  )

  it('opens the sidebar over the page where there is no room for it', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        Object.assign(new EventTarget(), {
          matches: false,
          media: query,
        }) as unknown as MediaQueryList,
    )
    const { user, address } = renderApp('/account', { signedIn: true })
    const open = await screen.findByRole('button', { name: 'Abrir o menu' })

    await user.click(open)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(open).toHaveFocus()

    await user.click(open)
    const drawer = await screen.findByRole('dialog', { name: 'Principal' })
    await user.click(within(drawer).getByRole('link', { name: 'Início' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(address()).toBe('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })
})
