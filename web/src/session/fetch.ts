import { ApiError, errorFrom } from '@/api/errors'
import type { components } from '@/api/schema'
import { i18n } from '@/i18n'
import { pinKeyOf } from './pin-key'
import {
  currentSession,
  dropAccessToken,
  endSession,
  isSignedIn,
  keepSignedIn,
  requirePin,
  usableAccessToken,
} from './store'

/** The refreshes on their way, so requests at the same time share one. */
const refreshes = new Map<string, Promise<string>>()

/**
 * `fetch`, as the account in use. It gets a new access token when there is none or the API
 * refuses it, and then tries again, once.
 *
 * Only the API can sign the device out. When it cannot be reached, the request fails and the
 * device stays signed in. When the account was closed and needs its PIN, the request fails too, and
 * the router leads to the page that asks for it.
 */
export async function sessionFetch(request: Request): Promise<Response> {
  const session = currentSession()
  if (!session) return fetch(request)

  const again = request.clone()
  const token = usableAccessToken(session.id) ?? (await refresh(session.id))
  const response = await fetch(withToken(request, token))
  if (!(await refusesToken(response))) return response

  dropAccessToken(session.id, token)
  const newToken = usableAccessToken(session.id) ?? (await refresh(session.id))
  return fetch(withToken(again, newToken))
}

function withToken(request: Request, token: string): Request {
  request.headers.set('Authorization', `Bearer ${token}`)
  return request
}

async function refusesToken(response: Response): Promise<boolean> {
  // A wrong password is a 401 too, and a new access token would not help. `pin_required` may only
  // mean that the token is from before the account was opened in another tab.
  if (response.status !== 401 && response.status !== 403) return false
  const { code } = await errorFrom(response.clone())
  return code === 'unauthorized' || code === 'pin_required'
}

function refresh(sessionId: string): Promise<string> {
  let refreshing = refreshes.get(sessionId)
  if (!refreshing) {
    refreshing = askForToken(sessionId).finally(() => refreshes.delete(sessionId))
    refreshes.set(sessionId, refreshing)
  }
  return refreshing
}

async function askForToken(sessionId: string): Promise<string> {
  const key = pinKeyOf(sessionId)
  const response = await fetch(`/api/sessions/${sessionId}/refresh`, {
    method: 'POST',
    headers: {
      'Accept-Language': i18n.language,
      ...(key && { 'Content-Type': 'application/json' }),
    },
    body: key && JSON.stringify({ pin_key: key }),
  })
  if (response.status === 401) endSession(sessionId, { onPurpose: false })
  // The account was closed or opened meanwhile, so the answer is about a key that is gone.
  else if (pinKeyOf(sessionId) !== key) return askForToken(sessionId)
  if (!response.ok) {
    const error = await errorFrom(response)
    if (error.code === 'pin_required') requirePin(sessionId)
    throw error
  }

  const signedIn = (await response.json()) as components['schemas']['SignedInResource']
  // The person may have signed out meanwhile.
  if (!isSignedIn(sessionId)) throw new ApiError({ status: 401, code: 'session_ended' })
  keepSignedIn(signedIn)
  return signedIn.access_token
}
