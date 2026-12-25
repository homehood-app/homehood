import { leaveSession } from '@/session/store'

/** Leaves the account in use, so that somebody can pick another one, or the same one again. */
export function leaveAccount() {
  leaveSession()
}
