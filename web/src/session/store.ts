/**
 * The accounts signed in on this device.
 *
 * The device keeps only which sessions there are, and which one is in use. Neither is a secret:
 * what proves a session is a cookie that scripts cannot read. Access tokens stay in memory.
 */
import * as z from 'zod'
import type { components } from '@/api/schema'
import { deviceStorage } from '@/lib/storage'

const KEY = 'homehood.sessions'

const storedSchema = z.object({
  // One for each account, so a device can be signed in to several.
  sessions: z.array(z.object({ id: z.uuid(), accountId: z.uuid() })),
  /** The id of the session in use. */
  current: z.uuid().nullable(),
})

type Stored = z.infer<typeof storedSchema>
export type Session = Stored['sessions'][number]
type SignedIn = components['schemas']['SignedInResource']

const NONE: Stored = { sessions: [], current: null }
/** Stop using an access token a little before it expires, for the time a request takes. */
const MARGIN_MS = 30_000

let stored = read() ?? NONE
let leftOnPurpose = false
const accessTokens = new Map<string, { token: string; expiresAt: number }>()
const listeners = new Set<() => void>()

function read(): Stored | null {
  try {
    const parsed = storedSchema.safeParse(JSON.parse(deviceStorage.read(KEY) ?? 'null'))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

function change(next: Stored) {
  const before = currentSession()?.id
  stored = next
  for (const id of accessTokens.keys()) {
    if (!isSignedIn(id)) accessTokens.delete(id)
  }
  if (currentSession()?.id !== before) listeners.forEach((listener) => listener())
}

function save(next: Stored) {
  deviceStorage.write(KEY, JSON.stringify(next))
  change(next)
}

/** The session in use, if this device is signed in. */
export function currentSession(): Session | undefined {
  return stored.sessions.find((session) => session.id === stored.current)
}

export function isSignedIn(sessionId: string): boolean {
  return stored.sessions.some((session) => session.id === sessionId)
}

/** Signs this device in to an account, and puts the account in use. */
export function startSession(signedIn: SignedIn) {
  const session = { id: signedIn.session_id, accountId: signedIn.account.id }
  // Another tab may have changed it since. The API ended the last session of the same account.
  const others = (read() ?? stored).sessions.filter((s) => s.accountId !== session.accountId)
  leftOnPurpose = false
  save({ sessions: [...others, session], current: session.id })
  keepAccessToken(signedIn)
}

/** Forgets a session that ended, or that the person asked to end. */
export function endSession(sessionId: string, options: { onPurpose: boolean }) {
  const latest = read() ?? stored
  if (sessionId === stored.current) leftOnPurpose = options.onPurpose
  save({
    sessions: latest.sessions.filter((session) => session.id !== sessionId),
    current: latest.current === sessionId ? null : latest.current,
  })
}

/** Whether the person signed out, rather than being signed out. */
export function hasLeftOnPurpose(): boolean {
  return leftOnPurpose
}

export function keepAccessToken(signedIn: SignedIn) {
  if (!isSignedIn(signedIn.session_id)) return
  accessTokens.set(signedIn.session_id, {
    token: signedIn.access_token,
    expiresAt: Date.now() + signedIn.access_token_expires_in * 1000 - MARGIN_MS,
  })
}

export function usableAccessToken(sessionId: string): string | undefined {
  const kept = accessTokens.get(sessionId)
  return kept && kept.expiresAt > Date.now() ? kept.token : undefined
}

/** Forgets an access token the API refused, unless a newer one already took its place. */
export function dropAccessToken(sessionId: string, token: string) {
  if (accessTokens.get(sessionId)?.token === token) accessTokens.delete(sessionId)
}

/** Calls the listener when another session comes into use, or none. */
export function onSessionChange(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Follows what happens in the other tabs: signing out in one signs out of them all. */
export function followSessions() {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return
    leftOnPurpose = true
    change(read() ?? NONE)
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
