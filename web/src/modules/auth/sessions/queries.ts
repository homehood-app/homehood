import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, deviceApi } from '@/api/client'
import { ApiError, unwrap } from '@/api/errors'
import type { components } from '@/api/schema'
import { useSignedIn } from '@/modules/auth/use-signed-in'
import { currentSession, endSession, learnSessions } from '@/session/store'

type Schemas = components['schemas']

export const devicesQuery = queryOptions({
  queryKey: ['devices'],
  queryFn: ({ signal }) => unwrap(api.GET('/sessions', { signal })),
  // It says when each one was last used.
  staleTime: 0,
})

/** The accounts signed in on this device, for whoever chooses which one to use. */
export const accountsOnDeviceQuery = queryOptions({
  queryKey: ['accounts-on-device'],
  queryFn: async ({ signal }) => {
    const accounts = await unwrap(deviceApi.GET('/sessions/on-this-device', { signal }))
    learnSessions(accounts)
    return accounts
  },
  // Another tab may sign in to one, or turn a PIN on.
  staleTime: 0,
})

/** Puts in use an account of this device that has no PIN. */
export function useSwitchAccount() {
  const onSignedIn = useSignedIn()
  return useMutation({
    mutationFn: (sessionId: string) =>
      unwrap(
        deviceApi.POST('/sessions/{session_id}/refresh', {
          params: { path: { session_id: sessionId } },
        }),
      ),
    onSuccess: onSignedIn,
    onError: (error, sessionId) => endIfEnded(sessionId, error),
  })
}

/** Forgets an account that was signed out of this device from another one. */
function endIfEnded(sessionId: string, error: unknown) {
  if (error instanceof ApiError && error.code === 'session_ended') {
    endSession(sessionId, { onPurpose: false })
  }
}

export function useSignIn() {
  const onSignedIn = useSignedIn()
  return useMutation({
    mutationFn: (body: Schemas['SignInRequest']) => unwrap(deviceApi.POST('/sessions', { body })),
    onSuccess: onSignedIn,
  })
}

/**
 * Signs this device out, or every device of the account. When the API cannot be reached the person stays signed in, because the
 * device would still hold what opens the account.
 */
export function useSignOut({ everywhere = false } = {}) {
  return useMutation({
    mutationFn: async () => {
      const session = currentSession()
      if (!session) return
      try {
        await unwrap(everywhere ? api.DELETE('/sessions') : api.DELETE('/sessions/current'))
      } catch (error) {
        // Somebody already signed it out from another device.
        if (!(error instanceof ApiError && error.status === 401)) throw error
      }
      endSession(session.id, { onPurpose: true })
    },
  })
}

/** Signs another device out of the account. */
export function useDisconnectDevice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (device: Schemas['DeviceResource']) => {
      try {
        await unwrap(
          api.DELETE('/sessions/{session_id}', {
            params: { path: { session_id: device.session_id } },
          }),
        )
      } catch (error) {
        // It was already signed out, which is what the person wants.
        if (!(error instanceof ApiError && error.code === 'device_not_found')) throw error
      }
    },
    onSuccess: (_, device) => {
      queryClient.setQueryData(devicesQuery.queryKey, (devices) =>
        devices?.filter(({ session_id }) => session_id !== device.session_id),
      )
      return queryClient.invalidateQueries(devicesQuery)
    },
  })
}
