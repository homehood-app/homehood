/**
 * Takes the place of src/api/client.ts in the tests of the pages:
 *
 *   vi.mock('@/api/client', () => import('@/test/fake-api'))
 *
 * It is the same typed client, over answers that the test gives. Its requests never leave, and
 * asking for something without an answer fails the test.
 */
import createClient from 'openapi-fetch'
import type { components, paths } from '@/api/schema'

type Schemas = components['schemas']
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'
type Route = `${Method} ${keyof paths & string}`
type Answer = { status: number; body?: unknown; headers?: Record<string, string> }

let answers = new Map<Route, (() => Answer | Promise<Answer>)[]>()
/** What the page asked for, in order. */
export let requests: { route: Route; path: string; body: unknown }[] = []

export function resetFakeApi() {
  answers = new Map()
  requests = []
}

/** Answers a route. Several answers are given in order, and the last one from then on. */
export function answer(route: Route, ...given: (Answer | (() => Answer | Promise<Answer>))[]) {
  answers.set(
    route,
    given.map((item) => (typeof item === 'function' ? item : () => item)),
  )
}

export const ok = (body: unknown, status = 200): Answer => ({ status, body })
export const noContent: Answer = { status: 204 }

/** An error, which the API explains in the language of the app. */
export function fail(
  status: number,
  code: string,
  {
    message = 'Uma explicação da API.',
    language = 'pt',
    fields,
  }: { message?: string; language?: string; fields?: string[] } = {},
): Answer {
  const details = fields?.map((field) => ({ field, code: 'value_error', message: 'Não é válido.' }))
  return {
    status,
    body: { error: { code, message, details: details ?? null } },
    headers: { 'Content-Language': language },
  }
}

/** Nobody answers, as when there is no connection. */
export const unreachable = (): never => {
  throw new TypeError('Failed to fetch')
}

/** An answer that waits until the test lets it `arrive`, to see the page while it loads. */
export function late(answer: Answer) {
  let arrive = () => {}
  const promise = new Promise<Answer>((resolve) => {
    arrive = () => resolve(answer)
  })
  return { answer: () => promise, arrive }
}

async function fakeFetch(request: Request): Promise<Response> {
  const path = new URL(request.url).pathname
  const route = [...answers.keys()].find((key) => {
    const [method, template] = key.split(' ') as [string, string]
    const pattern = new RegExp(`^${template.replace(/\{\w+\}/g, '[^/]+')}$`)
    // A route without parameters comes first: /sessions/current is not a session.
    return method === request.method && pattern.test(path)
  })
  if (!route) throw new Error(`The test has no answer for ${request.method} ${path}`)

  const text = await request.text()
  requests.push({ route, path, body: text ? JSON.parse(text) : undefined })
  const queue = answers.get(route)!
  const { status, body, headers } = await (queue.length > 1 ? queue.shift()! : queue[0]!)()
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

export const api = createClient<paths>({ baseUrl: 'http://homehood.test', fetch: fakeFetch })
export const deviceApi = api

// --- What the API answers with ---

const ACCOUNT_ID = '01a2a854-0000-7000-8000-000000000001'
export const SESSION_ID = '01a2a854-0000-7000-8000-000000000002'
export const SIGN_UP_ID = '01a2a854-0000-7000-8000-000000000003'

export function anAccount(changes: Partial<Schemas['AccountResource']> = {}) {
  return {
    id: ACCOUNT_ID,
    name: 'Ana Ribeiro',
    email: 'ana@example.com',
    needs_email_confirmation: false,
    ...changes,
  } satisfies Schemas['AccountResource']
}

export const OTHER_SESSION_ID = '01a2a854-0000-7000-8000-000000000005'
/** Another person who uses the same device. */
export const BRUNO = anAccount({
  id: '01a2a854-0000-7000-8000-000000000004',
  name: 'Bruno Lima',
  email: 'bruno@example.com',
})

export function aSignedIn(account = anAccount(), sessionId = SESSION_ID, pinKey?: string) {
  return {
    status: 'signed_in',
    session_id: sessionId,
    access_token: 'access-token',
    access_token_expires_in: 600,
    pin_key: pinKey,
    account,
  } satisfies Schemas['SignedInResource']
}

export function anAccountOnDevice(
  { session_id, account }: Schemas['SignedInResource'] = aSignedIn(),
  { hasPin = false }: { hasPin?: boolean } = {},
) {
  return {
    session_id,
    account_id: account.id,
    name: account.name,
    email: account.email,
    has_pin: hasPin,
    is_open: !hasPin,
  } satisfies Schemas['AccountOnDeviceResource']
}

export function aWaitingSignUp(email = 'ana@example.com') {
  return {
    status: 'waiting_for_code',
    sign_up_id: SIGN_UP_ID,
    email,
    code_expires_at: new Date(Date.now() + 15 * 60_000).toISOString(),
  } satisfies Schemas['PendingSignUpResource']
}

export function aDevice(changes: Partial<Schemas['DeviceResource']> = {}) {
  return {
    session_id: SESSION_ID,
    user_agent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/149.0.0.0 Safari/537.36',
    signed_in_at: new Date().toISOString(),
    last_used_at: new Date().toISOString(),
    is_current: true,
    ...changes,
  } satisfies Schemas['DeviceResource']
}
