import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { chooseLanguage } from '@/i18n'
import { renderApp, resetDevice } from '@/test/render-app'

describe('The title of the tab', () => {
  beforeEach(() => resetDevice())
  afterEach(() => chooseLanguage('device'))

  it('names the page', async () => {
    renderApp('/nowhere')

    await screen.findByRole('heading', { level: 1 })
    expect(document.title).toBe('Esta página não existe · Homehood')
  })

  it('follows the language', async () => {
    renderApp('/nowhere')
    await screen.findByRole('heading', { level: 1 })

    chooseLanguage('en')
    await waitFor(() => expect(document.title).toBe('This page does not exist · Homehood'))
  })
})
