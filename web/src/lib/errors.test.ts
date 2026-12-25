import { describe, expect, it } from 'vitest'
import { ApiError, errorFrom } from '@/api/errors'
import { i18n } from '@/i18n'
import { describeError } from './errors'

const answer = (body: unknown, language?: string) =>
  errorFrom(
    Response.json(body, {
      status: 409,
      headers: language ? { 'Content-Language': language } : undefined,
    }),
  )
const inUse = (message: string) => ({ error: { code: 'email_in_use', message, details: null } })

describe('describeError', () => {
  it.each([
    ['pt-BR', 'pt', 'Esse e-mail já tem uma conta.'],
    ['en', 'en', 'This email already has an account.'],
  ])('shows what the API wrote in the language of the app: %s', async (app, api, message) => {
    await i18n.changeLanguage(app)

    expect(describeError(await answer(inUse(message), api), i18n.t, app)).toBe(message)
  })

  it.each([
    ['pt-BR', 'en'],
    ['pt-BR', undefined],
    ['en', 'pt'],
  ])('never shows another language: the app in %s and the API in %s', async (app, api) => {
    await i18n.changeLanguage(app)

    expect(describeError(await answer(inUse('Something else.'), api), i18n.t, app)).toBeNull()
  })

  it('has its own words for what does not come from the API', async () => {
    await i18n.changeLanguage('pt-BR')
    const describe = (error: unknown) => describeError(error, i18n.t, 'pt-BR')

    expect(describe(new TypeError('Failed to fetch'))).toMatch(/^Não conseguimos falar com/)
    expect(describe(await errorFrom(new Response('Bad gateway', { status: 502 })))).toMatch(
      /^Algo deu errado do nosso lado/,
    )
    expect(describe(new ApiError({ status: 401, code: 'session_ended' }))).toMatch(
      /^Algo deu errado do nosso lado/,
    )
  })
})
