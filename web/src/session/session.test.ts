import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/api/client'
import { i18n } from '@/i18n'
import type { Session } from './store'
import {
  currentSession,
  endSession,
  followSessions,
  hasLeftOnPurpose,
  onSessionChange,
  sessionsOnDevice,
  startSession,
} from './store'

// A browser takes `/api/account`, and Node wants to know where that is. The client looks for
// `Request` when it is created, so this has to happen before the imports.
vi.hoisted(() => {
  const NodeRequest = globalThis.Request
  globalThis.Request = class extends NodeRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(typeof input === 'string' ? new URL(input, window.location.href) : input, init)
    }
  }
})

// These tests are about what is below the API client, so they replace `fetch` itself.
const KEY = 'homehood.sessions'
const SESSION = '01a2a854-0000-7000-8000-00000000000a'
const OTHER_SESSION = '01a2a854-0000-7000-8000-00000000000b'
const ACCOUNT = '01a2a854-0000-7000-8000-00000000000c'
const OTHER_ACCOUNT = '01a2a854-0000-7000-8000-00000000000d'

function signedIn(token: string, sessionId = SESSION, accountId = ACCOUNT, expiresIn = 600) {
  return {
    status: 'signed_in' as const,
    session_id: sessionId,
    access_token: token,
    access_token_expires_in: expiresIn,
    account: {
      id: accountId,
      name: 'Ana',
      email: 'a@example.com',
      needs_email_confirmation: false,
    },
  }
}

const json = (status: number, body: unknown) => Response.json(body, { status })
const error = (status: number, code: string) =>
  json(status, { error: { code, message: '', details: null } })

/** An API that takes only one access token, and gives it when asked to refresh. */
function fakeServer(valid: string, refresh: () => Response | Promise<Response>) {
  const calls: string[] = []
  const fetch = vi.fn(async (input: Request | string, init?: RequestInit) => {
    const request = new Request(
      new URL(typeof input === 'string' ? input : input.url, location.href),
      {
        method: typeof input === 'string' ? init?.method : input.method,
      },
    )
    const { pathname } = new URL(request.url)
    if (pathname.endsWith('/refresh')) {
      calls.push('refresh')
      return refresh()
    }
    const headers = typeof input === 'string' ? new Headers() : input.headers
    const body = typeof input === 'string' ? '' : await input.text()
    calls.push(`${headers.get('Authorization')} ${body}`.trim())
    return headers.get('Authorization') === `Bearer ${valid}`
      ? json(200, {})
      : error(401, 'unauthorized')
  })
  vi.stubGlobal('fetch', fetch)
  return { calls, fetch }
}

const refreshesIn = (calls: string[]) => calls.filter((call) => call === 'refresh').length
const storedSessions = () =>
  JSON.parse(localStorage.getItem(KEY)!) as { sessions: Session[]; current: string | null }

beforeEach(() => {
  for (const { id } of sessionsOnDevice()) endSession(id, { onPurpose: false })
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('Calling the API', () => {
  it('sends the access token and the language of the app', async () => {
    await i18n.changeLanguage('pt-BR')
    startSession(signedIn('good'))
    const { calls, fetch } = fakeServer('good', () => error(500, 'internal_error'))

    await api.GET('/account')

    expect(calls).toEqual(['Bearer good'])
    expect((fetch.mock.calls[0]![0] as Request).headers.get('Accept-Language')).toBe('pt-BR')
  })

  it('refreshes once for all the requests that were refused, and tries them again', async () => {
    startSession(signedIn('old'))
    const { calls } = fakeServer('new', () => json(200, signedIn('new')))

    const results = await Promise.all([
      api.GET('/account'),
      api.GET('/sessions'),
      api.POST('/account/email-confirmation', { body: { code: '123456' } }),
    ])

    expect(results.map(({ response }) => response.status)).toEqual([200, 200, 200])
    expect(refreshesIn(calls)).toBe(1)
    // What was sent the first time is sent again.
    expect(calls).toContain('Bearer new {"code":"123456"}')
  })

  it('gets an access token first when there is none, as after a reload, or it expired', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    startSession(signedIn('old'))
    vi.setSystemTime(Date.now() + 9.9 * 60_000)
    const { calls } = fakeServer('new', () => json(200, signedIn('new')))

    await Promise.all([api.GET('/account'), api.GET('/sessions')])

    expect(calls).toEqual(['refresh', 'Bearer new', 'Bearer new'])
  })

  it('refreshes in the language of the app too', async () => {
    await i18n.changeLanguage('pt-BR')
    startSession(signedIn('old'))
    const { fetch } = fakeServer('new', () => json(200, signedIn('new')))

    await api.GET('/account')

    const refresh = fetch.mock.calls.find(([input]) => typeof input === 'string')
    expect(new Headers(refresh?.[1]?.headers).get('Accept-Language')).toBe('pt-BR')
  })

  it('signs the device out when the API refuses to refresh', async () => {
    startSession(signedIn('old'))
    const { calls } = fakeServer('new', () => error(401, 'session_ended'))
    const changed = vi.fn()
    const stop = onSessionChange(changed)

    await expect(api.GET('/account')).rejects.toMatchObject({ code: 'session_ended' })

    expect(currentSession()).toBeUndefined()
    expect(hasLeftOnPurpose()).toBe(false)
    expect(storedSessions().sessions).toEqual([])
    expect(changed).toHaveBeenCalledOnce()
    expect(refreshesIn(calls)).toBe(1)
    stop()
  })

  it.each([
    ['there is no connection', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the API is starting', () => new Response('Bad gateway', { status: 502 })],
    ['the API breaks', () => error(500, 'internal_error')],
  ])('stays signed in when %s', async (_, refresh) => {
    startSession(signedIn('old'))
    const server = fakeServer('new', refresh)

    await expect(api.GET('/account')).rejects.toThrow()
    expect(currentSession()).toMatchObject({ id: SESSION, accountId: ACCOUNT })

    // And works again when the API is back.
    server.calls.length = 0
    fakeServer('new', () => json(200, signedIn('new')))
    expect((await api.GET('/account')).response.status).toBe(200)
  })

  it('does not refresh because of a wrong password, nor try again', async () => {
    startSession(signedIn('good'))
    const fetch = vi.fn(async () => error(401, 'wrong_credentials'))
    vi.stubGlobal('fetch', fetch)

    await api.POST('/sessions', { body: { email: 'a@example.com', password: 'x' } })

    expect(fetch).toHaveBeenCalledOnce()
  })

  it('tries again only once', async () => {
    startSession(signedIn('old'))
    const { calls } = fakeServer('never', () => json(200, signedIn('refused too')))

    const { response } = await api.GET('/account')

    expect(response.status).toBe(401)
    expect(refreshesIn(calls)).toBe(1)
  })

  it('does not sign in again when a refresh arrives after signing out', async () => {
    startSession(signedIn('old'))
    fakeServer('new', () => {
      endSession(SESSION, { onPurpose: true })
      return json(200, signedIn('new'))
    })

    await expect(api.GET('/account')).rejects.toMatchObject({ code: 'session_ended' })

    expect(currentSession()).toBeUndefined()
  })
})

describe('The sessions of the device', () => {
  it('keep no token and no personal data', () => {
    startSession(signedIn('secret'))

    expect(storedSessions()).toEqual({
      sessions: [{ id: SESSION, accountId: ACCOUNT, hasPin: false }],
      current: SESSION,
      refusedPin: [],
    })
  })

  it('have room for several accounts, one session for each', () => {
    startSession(signedIn('a'))
    startSession(signedIn('b', OTHER_SESSION, OTHER_ACCOUNT))
    expect(storedSessions().sessions).toHaveLength(2)

    // Signing in again to the first account replaces its session.
    const newer = '01a2a854-0000-7000-8000-00000000000e'
    startSession(signedIn('c', newer))

    expect(storedSessions().sessions.map(({ id }) => id)).toEqual([OTHER_SESSION, newer])
    expect(currentSession()?.id).toBe(newer)
  })

  it('end in every tab when one signs out', () => {
    startSession(signedIn('good'))
    const stopFollowing = followSessions()
    const changed = vi.fn()
    const stopListening = onSessionChange(changed)

    localStorage.setItem(KEY, JSON.stringify({ sessions: [], current: null }))
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }))

    expect(currentSession()).toBeUndefined()
    expect(changed).toHaveBeenCalledOnce()
    stopFollowing()
    stopListening()
  })

  it('are none when what is stored makes no sense', async () => {
    for (const nonsense of [
      '{',
      '{"sessions":"x"}',
      '{"sessions":[{"id":"../x"}],"current":"../x"}',
    ]) {
      localStorage.setItem(KEY, nonsense)
      vi.resetModules()
      const fresh = await import('./store')
      expect(fresh.currentSession()).toBeUndefined()
    }
  })
})
