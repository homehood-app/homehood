import { fireEvent } from '@testing-library/react'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { currentSession, forgetPin, openSession, startSession } from '@/session/store'
import { answer, aSignedIn, noContent, requests, SESSION_ID } from '@/test/fake-api'
import { resetDevice } from '@/test/render-app'
import { followUse, IDLE_LIMIT_MS } from './idle'

vi.mock('@/api/client', () => import('@/test/fake-api'))

const MINUTE = 60_000
const asked = (route: string) => requests.filter((request) => request.route === route).length
const reports = () => asked('POST /sessions/current/activity')
const closings = () => asked('POST /sessions/{session_id}/close')

function follow() {
  onTestFinished(followUse())
}

describe('An account with a PIN', () => {
  beforeEach(async () => {
    vi.useFakeTimers()
    onTestFinished(() => void vi.useRealTimers())
    await resetDevice()
    answer('POST /sessions/current/activity', noContent)
    answer('POST /sessions/{session_id}/close', noContent)
  })

  it('closes after 5 minutes without use, here and in the API', async () => {
    follow()
    startSession(aSignedIn(undefined, undefined, 'key'))

    await vi.advanceTimersByTimeAsync(IDLE_LIMIT_MS - 1000)
    expect(openSession()).toBeDefined()
    await vi.advanceTimersByTimeAsync(1000)

    expect(openSession()).toBeUndefined()
    expect(currentSession()?.id).toBe(SESSION_ID)
    expect(closings()).toBe(1)
  })

  it('closes even when the API cannot be reached', async () => {
    answer('POST /sessions/{session_id}/close', () => {
      throw new TypeError('Failed to fetch')
    })
    follow()
    startSession(aSignedIn(undefined, undefined, 'key'))

    await vi.advanceTimersByTimeAsync(IDLE_LIMIT_MS)

    expect(openSession()).toBeUndefined()
  })

  it.each(['pointerDown', 'pointerMove', 'keyDown', 'wheel', 'touchStart', 'scroll'] as const)(
    'stays open with %s',
    async (use) => {
      follow()
      startSession(aSignedIn(undefined, undefined, 'key'))

      for (let minute = 0; minute < 8; minute += 1) {
        await vi.advanceTimersByTimeAsync(MINUTE)
        fireEvent[use](document.body)
      }

      expect(openSession()).toBeDefined()
    },
  )

  it('stays open with the use of another tab', async () => {
    follow()
    startSession(aSignedIn(undefined, undefined, 'key'))

    await vi.advanceTimersByTimeAsync(4 * MINUTE)
    localStorage.setItem('homehood.last-use', String(Date.now()))
    await vi.advanceTimersByTimeAsync(4 * MINUTE)
    expect(openSession()).toBeDefined()

    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(openSession()).toBeUndefined()
  })

  it('closes when the computer wakes up, and the first movement does not save it', () => {
    follow()
    startSession(aSignedIn(undefined, undefined, 'key'))

    // The time passes, and no timer runs.
    vi.setSystemTime(Date.now() + 60 * MINUTE)
    fireEvent.pointerMove(document.body)

    expect(openSession()).toBeUndefined()
  })

  it('checks the time when the tab becomes visible', () => {
    follow()
    startSession(aSignedIn(undefined, undefined, 'key'))

    vi.setSystemTime(Date.now() + 60 * MINUTE)
    document.dispatchEvent(new Event('visibilitychange'))

    expect(openSession()).toBeUndefined()
  })

  it('does not start counting again with a reload', () => {
    startSession(aSignedIn(undefined, undefined, 'key'))
    localStorage.setItem('homehood.last-use', String(Date.now() - 6 * MINUTE))

    follow()

    expect(openSession()).toBeUndefined()
  })

  it('tells the API about the use once a minute, and at the end of the last one', async () => {
    follow()
    startSession(aSignedIn(undefined, undefined, 'key'))

    for (let second = 0; second < 30; second += 1) {
      await vi.advanceTimersByTimeAsync(1000)
      fireEvent.pointerMove(document.body)
    }
    expect(reports()).toBe(1)

    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(reports()).toBe(2)

    // Nobody is there anymore.
    await vi.advanceTimersByTimeAsync(2 * MINUTE)
    expect(reports()).toBe(2)
  })
})

describe('An account without a PIN', () => {
  beforeEach(async () => {
    vi.useFakeTimers()
    onTestFinished(() => void vi.useRealTimers())
    await resetDevice()
  })

  it('stays open, and tells nothing', async () => {
    follow()
    startSession(aSignedIn())

    fireEvent.pointerMove(document.body)
    await vi.advanceTimersByTimeAsync(60 * MINUTE)

    expect(openSession()).toBeDefined()
    expect(requests).toEqual([])
    expect(localStorage.getItem('homehood.last-use')).toBeNull()
  })

  it('is what is left when somebody turns the PIN off', async () => {
    follow()
    startSession(aSignedIn(undefined, undefined, 'key'))
    forgetPin(SESSION_ID)

    await vi.advanceTimersByTimeAsync(60 * MINUTE)

    expect(openSession()).toBeDefined()
  })
})
