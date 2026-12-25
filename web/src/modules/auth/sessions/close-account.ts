import { deviceApi } from '@/api/client'
import { currentSession, leaveSession, requirePin } from '@/session/store'

/** Asks for the PIN of an account again, in every tab. */
export function closeAccount(sessionId: string) {
  requirePin(sessionId)
  closeInApi(sessionId)
}

/** Leaves the account in use, so that somebody can pick another one, or the same one again. */
export function leaveAccount() {
  const session = currentSession()
  leaveSession()
  if (session?.hasPin) closeInApi(session.id)
}

/**
 * Closes an account in the API, so that its key and its access tokens stop working. When the API
 * cannot be reached, it closes by itself 5 minutes after the last use.
 */
function closeInApi(sessionId: string) {
  deviceApi
    .POST('/sessions/{session_id}/close', { params: { path: { session_id: sessionId } } })
    .catch(() => {})
}
