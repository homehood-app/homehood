import { useMutation } from '@tanstack/react-query'
import { api, deviceApi } from '@/api/client'
import { unwrap } from '@/api/errors'
import type { components } from '@/api/schema'
import { currentSession, forgetPin, keepSignedIn } from '@/session/store'

type Schemas = components['schemas']

/** Protects the account in use on this device. It stays open. */
export function useTurnOnPin() {
  return useMutation({
    mutationFn: (pin: string) => unwrap(api.POST('/sessions/current/pin', { body: { pin } })),
    onSuccess: keepSignedIn,
  })
}

/** Checks the PIN or the password before asking for more, by opening what is already open. */
export function useCheckProof() {
  return useMutation({
    mutationFn: (proof: Schemas['PinOrPasswordRequest']) =>
      unwrap(
        deviceApi.POST('/sessions/{session_id}/open', {
          params: { path: { session_id: currentSession()?.id ?? '' } },
          body: proof,
        }),
      ),
    onSuccess: keepSignedIn,
  })
}

export function useChangePin() {
  return useMutation({
    mutationFn: (body: Schemas['ChangePinRequest']) =>
      unwrap(api.PUT('/sessions/current/pin', { body })),
  })
}

export function useTurnOffPin() {
  return useMutation({
    mutationFn: async (proof: Schemas['PinOrPasswordRequest']) => {
      const sessionId = currentSession()?.id
      await unwrap(api.POST('/sessions/current/pin/turn-off', { body: proof }))
      if (sessionId) forgetPin(sessionId)
    },
  })
}
