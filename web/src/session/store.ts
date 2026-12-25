/**
 * The accounts signed in on this device.
 *
 * The device keeps which sessions there are, which one is in use, and which ones have a PIN. None
 * of it is a secret: what proves a session is a cookie that scripts cannot read. Access tokens stay
 * in memory, and the key of an account with a PIN stays in the tab.
 */
import { useSyncExternalStore } from 'react'
import * as z from 'zod'
import type { components } from '@/api/schema'
import { deviceStorage } from '@/lib/storage'
import { forgetPinKey, keepPinKey, pinKeyOf } from './pin-key'
import { followTabs, tellTabs, type TabMessage } from './tabs'

const KEY = 'homehood.sessions'

const storedSchema = z.object({
  // One for each account, so a device can be signed in to several.
  sessions: z.array(
    z.object({
      id: z.uuid(),
      accountId: z.uuid(),
      hasPin: z.boolean().default(false),
    }),
  ),
  /** The id of the session in use. */
  current: z.uuid().nullable(),
  /** The accounts that chose not to have a PIN here. It outlives their sessions. */
  refusedPin: z.array(z.uuid()).default([]),
})

type Stored = z.infer<typeof storedSchema>
export type Session = Stored['sessions'][number]
type SignedIn = components['schemas']['SignedInResource']
type AccountOnDevice = components['schemas']['AccountOnDeviceResource']

const NONE: Stored = { sessions: [], current: null, refusedPin: [] }
/** Stop using an access token a little before it expires, for the time a request takes. */
const MARGIN_MS = 30_000
/** How long another tab has to give the key. They are in the same browser, so it is a lot. */
const TABS_ANSWER_MS = 150

let stored = read() ?? NONE
let leftOnPurpose = false
/** The last key that the API refused, or that was closed. Another tab may still offer it. */
let deadKey: string | undefined
const accessTokens = new Map<string, { token: string; expiresAt: number }>()
const sessionListeners = new Set<() => void>()
const listeners = new Set<() => void>()

function read(): Stored | null {
  try {
    const parsed = storedSchema.safeParse(JSON.parse(deviceStorage.read(KEY) ?? 'null'))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/**
 * Every change goes through here. It forgets what the change leaves without use, and then tells
 * whoever listens, once.
 */
function change(apply: () => void) {
  const before = { current: currentSession()?.id, open: openSession()?.id }
  apply()
  for (const id of accessTokens.keys()) {
    if (id !== currentSession()?.id) accessTokens.delete(id)
  }
  forgetPinKey({ exceptOf: currentSession()?.id })
  if (currentSession()?.id !== before.current || openSession()?.id !== before.open) {
    // Before the others, so that the data of one account is gone when the page draws again.
    sessionListeners.forEach((listener) => listener())
  }
  listeners.forEach((listener) => listener())
}

function save(next: Stored) {
  stored = next
  deviceStorage.write(KEY, JSON.stringify(next))
}

/** What the device has now. Another tab may have changed it since. */
const latest = () => read() ?? stored

function withSession(id: string, changes: Partial<Session>): Stored {
  const device = latest()
  return {
    ...device,
    sessions: device.sessions.map((s) => (s.id === id ? { ...s, ...changes } : s)),
  }
}

/** The session in use, if this device is signed in. Its PIN may have to be typed first. */
export function currentSession(): Session | undefined {
  return stored.sessions.find((session) => session.id === stored.current)
}

/** The session in use, when this tab can use it: it has no PIN, or the tab has the key. */
export function openSession(): Session | undefined {
  const session = currentSession()
  return session && (!session.hasPin || pinKeyOf(session.id)) ? session : undefined
}

export function isSignedIn(sessionId: string): boolean {
  return stored.sessions.some((session) => session.id === sessionId)
}

/** Every account signed in on this device, as far as the device knows. */
export function sessionsOnDevice(): Session[] {
  return stored.sessions
}

/** Puts an account in use: one that has just signed in, or one that was already on the device. */
export function startSession(signedIn: SignedIn) {
  const device = latest()
  const accountId = signedIn.account.id
  // The API ended the last session of the same account.
  const others = device.sessions.filter((session) => session.accountId !== accountId)
  const session = { id: signedIn.session_id, accountId, hasPin: Boolean(signedIn.pin_key) }
  leftOnPurpose = false
  change(() => {
    save({ ...device, sessions: [...others, session], current: session.id })
    keepSecrets(signedIn)
  })
}

/** Forgets a session that ended, or that the person asked to end. */
export function endSession(sessionId: string, options: { onPurpose: boolean }) {
  const device = latest()
  if (sessionId === stored.current) leftOnPurpose = options.onPurpose
  change(() =>
    save({
      ...device,
      sessions: device.sessions.filter((session) => session.id !== sessionId),
      current: device.current === sessionId ? null : device.current,
    }),
  )
}

/** Leaves the account in use, in every tab. It stays signed in, for whoever picks it again. */
export function leaveSession() {
  leftOnPurpose = true
  change(() => save({ ...latest(), current: null }))
}

/** Whether the person signed out or left the account, rather than being signed out. */
export function hasLeftOnPurpose(): boolean {
  return leftOnPurpose
}

/** Keeps what the API gave to go on using a session. It also says whether there is a PIN. */
export function keepSignedIn(signedIn: SignedIn) {
  const session = stored.sessions.find(({ id }) => id === signedIn.session_id)
  if (!session) return
  const hasPin = Boolean(signedIn.pin_key)
  change(() => {
    if (session.hasPin !== hasPin) save(withSession(session.id, { hasPin }))
    keepSecrets(signedIn)
  })
}

function keepSecrets({ session_id: id, access_token: token, ...signedIn }: SignedIn) {
  accessTokens.set(id, {
    token,
    expiresAt: Date.now() + signedIn.access_token_expires_in * 1000 - MARGIN_MS,
  })
  if (id !== stored.current) return
  const key = signedIn.pin_key
  if (!key) return forgetPinKey()
  if (pinKeyOf(id) === key) return
  keepPinKey(id, key)
  tellTabs({ type: 'open', sessionId: id, key })
}

export function usableAccessToken(sessionId: string): string | undefined {
  const kept = accessTokens.get(sessionId)
  return kept && kept.expiresAt > Date.now() ? kept.token : undefined
}

/** Forgets an access token the API refused, unless a newer one already took its place. */
export function dropAccessToken(sessionId: string, token: string) {
  if (accessTokens.get(sessionId)?.token === token) accessTokens.delete(sessionId)
}

// --- PINs ---

/** Asks for the PIN of a session from now on, in every tab, because the API does. */
export function requirePin(sessionId: string) {
  const key = pinKeyOf(sessionId)
  if (key) tellTabs({ type: 'closed', sessionId, key })
  change(() => {
    if (!stored.sessions.find(({ id }) => id === sessionId)?.hasPin) {
      save(withSession(sessionId, { hasPin: true }))
    }
    if (key) forgetClosed(sessionId, key)
  })
}

function forgetClosed(sessionId: string, key: string) {
  deadKey = key
  if (pinKeyOf(sessionId) !== key) return
  forgetPinKey()
  accessTokens.delete(sessionId)
}

/** Notes that the account in use has no PIN on this device anymore. */
export function forgetPin(sessionId: string) {
  change(() => {
    save(withSession(sessionId, { hasPin: false }))
    forgetPinKey()
  })
}

/** Does not recommend a PIN to this account again, on this device. */
export function refusePin(accountId: string) {
  const device = latest()
  change(() => save({ ...device, refusedPin: [...new Set([...device.refusedPin, accountId])] }))
}

export function hasRefusedPin(accountId: string): boolean {
  return stored.refusedPin.includes(accountId)
}

/**
 * Says whether this tab can use the account in use. When it has a PIN and the tab has no key, as in
 * a new tab, another tab that has the account open gives it.
 */
export async function canUseSession(): Promise<boolean> {
  const session = currentSession()
  if (!session) return false
  if (openSession()) return true
  if (!tellTabs({ type: 'ask', sessionId: session.id })) return false
  await new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      sessionListeners.delete(finish)
      resolve()
    }
    const timer = setTimeout(finish, TABS_ANSWER_MS)
    sessionListeners.add(finish)
  })
  return openSession() !== undefined
}

function hear(message: TabMessage) {
  const { type, sessionId } = message
  if (type === 'ask') {
    const key = pinKeyOf(sessionId)
    if (key) tellTabs({ type: 'open', sessionId, key })
  } else if (type === 'closed') {
    change(() => forgetClosed(sessionId, message.key))
  } else if (currentSession()?.id === sessionId && !openSession() && message.key !== deadKey) {
    change(() => keepPinKey(sessionId, message.key))
  }
}

/**
 * Takes the list of accounts that the API found by the cookies of this device, which knows better
 * than what is stored. Only a refresh or the person ends the session in use.
 */
export function learnSessions(accounts: AccountOnDevice[]) {
  const device = latest()
  const inUse = device.sessions.filter(({ id }) => id === device.current)
  const others = accounts
    .filter((account) => inUse.every(({ accountId }) => accountId !== account.account_id))
    .map((account) => ({
      id: account.session_id,
      accountId: account.account_id,
      hasPin: account.has_pin,
    }))
  const next = { ...device, sessions: [...others, ...inUse] }
  if (JSON.stringify(next) !== JSON.stringify(stored)) change(() => save(next))
}

// --- Listening ---

/** Calls the listener when another session comes into use, or none, or when its PIN is asked for. */
export function onSessionChange(listener: () => void) {
  sessionListeners.add(listener)
  return () => void sessionListeners.delete(listener)
}

/** Calls the listener when anything here changes. */
export function onSessionsChange(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Follows the other tabs: signing out, switching accounts or closing one in a tab does it in all. */
export function followSessions() {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return
    leftOnPurpose = true
    change(() => {
      stored = read() ?? NONE
    })
  }
  window.addEventListener('storage', onStorage)
  const stopTabs = followTabs(hear)
  return () => {
    window.removeEventListener('storage', onStorage)
    stopTabs()
  }
}

export function useOpenSession(): Session | undefined {
  return useSyncExternalStore(onSessionsChange, openSession)
}

export function useSessionsOnDevice(): Session[] {
  return useSyncExternalStore(onSessionsChange, sessionsOnDevice)
}
