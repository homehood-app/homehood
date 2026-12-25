import { api } from '@/api/client'
import { deviceStorage } from '@/lib/storage'
import { onSessionsChange, openSession } from '@/session/store'
import { closeAccount } from './close-account'

/** The API closes the account after the same time, counting from the last time it heard of a use. */
export const IDLE_LIMIT_MS = 5 * 60_000
const REPORT_EVERY_MS = 60_000
/** Timers stop while the computer sleeps, so nothing waits for longer than this. */
const CHECK_EVERY_MS = 10_000
/** Moving the pointer makes many events, and one a second is enough. */
const NOTE_EVERY_MS = 1000

const KEY = 'homehood.last-use'
const USES = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'touchmove', 'scroll']

/**
 * Closes an account that has a PIN when nobody uses Homehood for 5 minutes, in any tab, and tells
 * the API while somebody does. The tabs share the time of the last use, which says nothing about
 * the person.
 */
export function followUse() {
  let followed: string | undefined
  // Also in memory, for a browser that blocks storage.
  let lastUse = 0
  let lastReport = 0
  let checkTimer: ReturnType<typeof setTimeout> | undefined
  let reportTimer: ReturnType<typeof setTimeout> | undefined

  function idleTime(): number {
    const shared = Number(deviceStorage.read(KEY)) || 0
    // Never less than zero, when the clock of the device was set back.
    return Math.max(0, Date.now() - Math.max(shared, lastUse))
  }

  function noteUse() {
    lastUse = Date.now()
    deviceStorage.write(KEY, String(lastUse))
  }

  /** Closes the account if it is time, and says whether it did. */
  function check(): boolean {
    clearTimeout(checkTimer)
    if (!followed) return false
    const left = IDLE_LIMIT_MS - idleTime()
    if (left <= 0) {
      closeAccount(followed)
      return true
    }
    checkTimer = setTimeout(check, Math.min(left, CHECK_EVERY_MS))
    return false
  }

  function report() {
    reportTimer = undefined
    lastReport = Date.now()
    // What goes wrong here shows in the next request of the page.
    api.POST('/sessions/current/activity').catch(() => {})
  }

  function onUse() {
    // First, because the first movement after a long time is not somebody who was here all along.
    if (!followed || Date.now() - lastUse < NOTE_EVERY_MS || check()) return
    noteUse()
    // At the end of a minute with a use, and not only at its start, or the API would count from
    // too early.
    if (reportTimer) return
    const wait = lastReport + REPORT_EVERY_MS - Date.now()
    if (wait <= 0) report()
    else reportTimer = setTimeout(report, wait)
  }

  function onSessions() {
    const session = openSession()
    const next = session?.hasPin ? session.id : undefined
    if (next === followed) return
    followed = next
    clearTimeout(reportTimer)
    reportTimer = undefined
    // The API may not have heard for a while of an account that was open in another tab, so the
    // first use here is reported at once.
    lastReport = 0
    // Somebody has just opened it, here or in another tab.
    if (next) noteUse()
    check()
  }

  const session = openSession()
  // After a reload the time goes on from where it was.
  if (session?.hasPin) followed = session.id
  check()

  const options = { capture: true, passive: true }
  USES.forEach((use) => window.addEventListener(use, onUse, options))
  window.addEventListener('focus', check)
  window.addEventListener('pageshow', check)
  document.addEventListener('visibilitychange', check)
  const stopSessions = onSessionsChange(onSessions)
  return () => {
    clearTimeout(checkTimer)
    clearTimeout(reportTimer)
    USES.forEach((use) => window.removeEventListener(use, onUse, options))
    window.removeEventListener('focus', check)
    window.removeEventListener('pageshow', check)
    document.removeEventListener('visibilitychange', check)
    stopSessions()
  }
}
