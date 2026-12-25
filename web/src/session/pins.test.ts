import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { api } from '@/api/client'
import {
  aSignedIn,
  anAccount,
  anAccountOnDevice,
  BRUNO,
  OTHER_SESSION_ID,
  SESSION_ID,
} from '@/test/fake-api'
import {
  canUseSession,
  currentSession,
  endSession,
  followSessions,
  forgetPin,
  hasRefusedPin,
  learnSessions,
  leaveSession,
  onSessionChange,
  openSession,
  refusePin,
  requirePin,
  sessionsOnDevice,
  startSession,
} from './store'

// A browser takes `/api/account`, and Node wants to know where that is.
vi.hoisted(() => {
  const NodeRequest = globalThis.Request
  globalThis.Request = class extends NodeRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(typeof input === 'string' ? new URL(input, window.location.href) : input, init)
    }
  }
})

const error = (status: number, code: string) =>
  Response.json({ error: { code, message: '', details: null } }, { status })

const signedIn = (pinKey?: string, token = 'token') => ({
  ...aSignedIn(undefined, undefined, pinKey),
  access_token: token,
})
const bruno = (pinKey?: string) => aSignedIn(BRUNO, OTHER_SESSION_ID, pinKey)

/** A device where the account in use has a PIN, and this tab does not have the key. */
function startClosed() {
  startSession(signedIn('gone'))
  requirePin(SESSION_ID)
}

/** Another tab, which hears what this one says and can answer. */
function anotherTab(onMessage: (message: { type: string }, tab: BroadcastChannel) => void) {
  const tab = new BroadcastChannel('homehood.pin-key')
  tab.onmessage = (event: MessageEvent) => onMessage(event.data, tab)
  onTestFinished(() => tab.close())
  return tab
}

beforeEach(() => {
  for (const { id } of sessionsOnDevice()) endSession(id, { onPurpose: false })
  localStorage.clear()
  sessionStorage.clear()
  vi.unstubAllGlobals()
  onTestFinished(followSessions())
})

describe('The key of an account with a PIN', () => {
  it('stays in the tab, and never on the device', () => {
    startSession(signedIn('the key'))

    expect(openSession()?.id).toBe(SESSION_ID)
    expect(sessionStorage.getItem('homehood.pin-key')).toContain('the key')
    expect(JSON.stringify(localStorage)).not.toContain('the key')
  })

  it('survives a reload, and not a new tab', async () => {
    startSession(signedIn('the key'))

    vi.resetModules()
    expect((await import('./store')).openSession()?.id).toBe(SESSION_ID)

    sessionStorage.clear()
    vi.resetModules()
    const newTab = await import('./store')
    expect(newTab.currentSession()?.id).toBe(SESSION_ID)
    expect(newTab.openSession()).toBeUndefined()
  })

  it('is forgotten when another account comes into use', () => {
    startSession(signedIn('the key'))
    startSession(bruno())

    expect(sessionStorage.getItem('homehood.pin-key')).toBeNull()
    expect(sessionsOnDevice().map(({ hasPin }) => hasPin)).toEqual([true, false])
  })

  it('is forgotten with the PIN, and the account stays open', () => {
    startSession(signedIn('the key'))
    const changed = vi.fn()
    onTestFinished(onSessionChange(changed))

    forgetPin(SESSION_ID)

    expect(openSession()).toMatchObject({ id: SESSION_ID, hasPin: false })
    expect(sessionStorage.getItem('homehood.pin-key')).toBeNull()
    expect(changed).not.toHaveBeenCalled()
  })
})

describe('The tabs', () => {
  it('give the key to a new one', async () => {
    startClosed()
    anotherTab((message, tab) => {
      if (message.type === 'ask') tab.postMessage({ type: 'open', sessionId: SESSION_ID, key: 'k' })
    })

    expect(await canUseSession()).toBe(true)
    expect(openSession()?.id).toBe(SESSION_ID)
  })

  it('do not hold a new one for long when none has the account open', async () => {
    startClosed()
    const before = Date.now()

    expect(await canUseSession()).toBe(false)
    expect(Date.now() - before).toBeLessThan(1000)
  })

  it('answer the one that asks', async () => {
    startSession(signedIn('the key'))
    const heard = vi.fn()

    anotherTab(heard).postMessage({ type: 'ask', sessionId: SESSION_ID })

    await vi.waitFor(() =>
      expect(heard.mock.calls[0]?.[0]).toEqual({
        type: 'open',
        sessionId: SESSION_ID,
        key: 'the key',
      }),
    )
  })

  it('close and open the account together', async () => {
    startSession(signedIn('the key'))
    const other = anotherTab(() => {})

    other.postMessage({ type: 'closed', sessionId: SESSION_ID, key: 'the key' })
    await vi.waitFor(() => expect(openSession()).toBeUndefined())
    expect(currentSession()?.id).toBe(SESSION_ID)

    other.postMessage({ type: 'open', sessionId: SESSION_ID, key: 'a new key' })
    await vi.waitFor(() => expect(openSession()?.id).toBe(SESSION_ID))
  })

  it('do not bring back a key that was closed', async () => {
    startClosed()
    anotherTab((message, tab) => {
      if (message.type === 'ask')
        tab.postMessage({ type: 'open', sessionId: SESSION_ID, key: 'gone' })
    })

    expect(await canUseSession()).toBe(false)
  })

  it('ignore what makes no sense', async () => {
    startClosed()
    const other = anotherTab(() => {})

    other.postMessage('open')
    other.postMessage({ type: 'open', sessionId: OTHER_SESSION_ID, key: 'of another account' })

    expect(await canUseSession()).toBe(false)
  })
})

describe('Calling the API with a PIN', () => {
  /** An API that takes one access token, and answers the refresh as the test says. */
  function fakeServer(valid: string, refresh: (body: string) => Response) {
    const fetch = vi.fn(async (input: Request | string, init?: RequestInit) => {
      if (typeof input === 'string') return refresh(String(init?.body ?? ''))
      return input.headers.get('Authorization') === `Bearer ${valid}`
        ? Response.json({})
        : error(403, 'pin_required')
    })
    vi.stubGlobal('fetch', fetch)
    return fetch
  }

  it('sends the key to refresh', async () => {
    startSession(signedIn('the key', 'from before'))
    const refresh = vi.fn(() => Response.json(signedIn('the key', 'new')))
    fakeServer('new', refresh)

    expect((await api.GET('/account')).response.status).toBe(200)
    expect(refresh).toHaveBeenCalledExactlyOnceWith('{"pin_key":"the key"}')
  })

  it('asks for the PIN when the API closed the account, and signs nobody out', async () => {
    startSession(signedIn('the key', 'from before'))
    fakeServer('none', () => error(403, 'pin_required'))
    const changed = vi.fn()
    onTestFinished(onSessionChange(changed))

    await expect(api.GET('/account')).rejects.toMatchObject({ code: 'pin_required' })

    expect(currentSession()?.id).toBe(SESSION_ID)
    expect(openSession()).toBeUndefined()
    expect(changed).toHaveBeenCalledOnce()
  })

  it('learns that a PIN was turned on in another browser tab', async () => {
    startSession(signedIn(undefined, 'from before'))
    fakeServer('none', () => error(403, 'pin_required'))

    await expect(api.GET('/account')).rejects.toMatchObject({ code: 'pin_required' })

    expect(currentSession()?.hasPin).toBe(true)
  })

  it('does not open the account when a refresh arrives after it was closed', async () => {
    startSession(signedIn('the key', 'from before'))
    let times = 0
    fakeServer('new', () => {
      times += 1
      if (times > 1) return error(403, 'pin_required')
      requirePin(SESSION_ID)
      return Response.json(signedIn('the key', 'new'))
    })

    await expect(api.GET('/account')).rejects.toMatchObject({ code: 'pin_required' })

    expect(openSession()).toBeUndefined()
  })
})

describe('The accounts of the device', () => {
  it('are the ones the API found, and the one in use stays', () => {
    startSession(bruno())
    startSession(signedIn())

    learnSessions([anAccountOnDevice(bruno(), { hasPin: true })])
    expect(sessionsOnDevice()).toMatchObject([
      { id: OTHER_SESSION_ID, hasPin: true },
      { id: SESSION_ID, hasPin: false },
    ])

    learnSessions([])
    expect(sessionsOnDevice().map(({ id }) => id)).toEqual([SESSION_ID])
  })

  it('remember who does not want a PIN, also after signing out', () => {
    const { id } = anAccount()
    startSession(signedIn())
    refusePin(id)
    startSession(bruno())
    learnSessions([anAccountOnDevice(), anAccountOnDevice(bruno())])
    endSession(SESSION_ID, { onPurpose: true })
    startSession(signedIn())

    expect(hasRefusedPin(id)).toBe(true)
    expect(hasRefusedPin(BRUNO.id)).toBe(false)
  })

  it('are all there when somebody leaves the one in use, and its key is gone', () => {
    startSession(bruno())
    startSession(signedIn('the key'))

    leaveSession()

    expect(currentSession()).toBeUndefined()
    expect(sessionsOnDevice()).toHaveLength(2)
    expect(sessionStorage.getItem('homehood.pin-key')).toBeNull()
  })
})
