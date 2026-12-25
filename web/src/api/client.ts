import createClient, { type Middleware } from 'openapi-fetch'
import { i18n } from '@/i18n'
import { sessionFetch } from '@/session/fetch'
import type { paths } from './schema'

/** Asks for errors and emails in the language the app is in. */
const language: Middleware = {
  onRequest({ request }) {
    request.headers.set('Accept-Language', i18n.language)
    return request
  },
}

/**
 * Typed client for the Homehood API, which calls it as the account in use.
 *
 * The types come from api/openapi.json: run `pnpm --filter web generate:api`
 * after the API changes. In development, Vite forwards /api to the API server.
 */
export const api = createClient<paths>({ baseUrl: '/api', fetch: sessionFetch })
api.use(language)
