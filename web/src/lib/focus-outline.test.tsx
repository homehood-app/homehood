import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { anAccount, answer, ok } from '@/test/fake-api'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

/** What the styles read. jsdom does not draw the outline itself. */
const showsOutline = () => !document.documentElement.hasAttribute('data-pointer')

beforeEach(async () => {
  await resetDevice()
  answer('GET /account', ok(anAccount()))
})

async function openHome() {
  const { user } = renderApp('/', { signedIn: true })
  return { user, button: await screen.findByRole('button', { name: /^Ana Ribeiro/ }) }
}

it.each([
  ['Ctrl+Tab', { key: 'Tab', ctrlKey: true }],
  ['Alt+Tab', { key: 'Tab', altKey: true }],
  ['Command+Tab', { key: 'Tab', metaKey: true }],
  ['Control', { key: 'Control' }],
  ['Meta', { key: 'Meta' }],
])('shows no outline to whoever uses the mouse and leaves with %s', async (_, shortcut) => {
  const { user, button } = await openHome()

  await user.click(button)
  fireEvent.keyDown(document.activeElement!, shortcut)
  fireEvent.blur(window)

  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  await waitFor(() => expect(button).toHaveFocus())
  expect(showsOutline()).toBe(false)
})

it('shows the outline as soon as the person uses the keyboard, and until the next click', async () => {
  const { user, button } = await openHome()
  await user.click(button)

  await user.keyboard('{ArrowDown}')
  expect(showsOutline()).toBe(true)
  fireEvent.blur(window)
  expect(showsOutline()).toBe(true)

  await user.click(button)
  expect(showsOutline()).toBe(false)
})
