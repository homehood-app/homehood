import { useMutation } from '@tanstack/react-query'
import { api } from '@/api/client'
import { ApiError, unwrap } from '@/api/errors'
import type { components } from '@/api/schema'
import { useSignedIn } from '@/modules/auth/use-signed-in'
import { currentSession, endSession } from '@/session/store'

export function useSignIn() {
  const onSignedIn = useSignedIn()
  return useMutation({
    mutationFn: (body: components['schemas']['SignInRequest']) =>
      unwrap(api.POST('/sessions', { body })),
    onSuccess: onSignedIn,
  })
}

/**
 * Signs this device out. When the API cannot be reached the person stays signed in, because the
 * device would still hold what opens the account.
 */
export function useSignOut() {
  return useMutation({
    mutationFn: async () => {
      const session = currentSession()
      if (!session) return
      try {
        await unwrap(api.DELETE('/sessions/current'))
      } catch (error) {
        // Somebody already signed it out from another device.
        if (!(error instanceof ApiError && error.status === 401)) throw error
      }
      endSession(session.id, { onPurpose: true })
    },
  })
}
