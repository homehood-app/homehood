import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { chooseLanguage } from '@/i18n'
import { renderApp, resetDevice } from '@/test/render-app'

vi.mock('@/api/client', () => import('@/test/fake-api'))

let height: number

beforeEach(() => {
  resetDevice()
  height = 400
  // jsdom has no layout.
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => height)
})

afterEach(() => {
  chooseLanguage('device')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const firstHeight = () =>
  screen
    .getByRole('main')
    .querySelector<HTMLElement>(':scope > div')!
    .style.getPropertyValue('--first-height')

it('keeps the form in place when an error makes it taller', async () => {
  const { user } = renderApp('/sign-in')
  const submit = await screen.findByRole('button', { name: 'Entrar' })
  expect(firstHeight()).toBe('400px')

  height = 450
  await user.click(submit)
  expect(await screen.findByText('Digite seu e-mail')).toBeInTheDocument()
  // The keyboard of some phones takes height from the window.
  act(() => void window.dispatchEvent(new Event('resize')))

  expect(firstHeight()).toBe('400px')
})

it('finds the place of the form again in another width or language', async () => {
  renderApp('/sign-in')
  await screen.findByRole('button', { name: 'Entrar' })

  height = 380
  vi.stubGlobal('innerWidth', 800)
  act(() => void window.dispatchEvent(new Event('resize')))
  expect(firstHeight()).toBe('380px')

  height = 420
  act(() => chooseLanguage('en'))
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  expect(firstHeight()).toBe('420px')
})
