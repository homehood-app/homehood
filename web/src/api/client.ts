import createClient from 'openapi-fetch'
import type { paths } from './schema'

/**
 * Typed client for the Homehood API.
 *
 * The types come from api/openapi.json: run `pnpm --filter web generate:api`
 * after the API changes. In development, Vite forwards /api to the API server.
 */
export const api = createClient<paths>({ baseUrl: '/api' })
