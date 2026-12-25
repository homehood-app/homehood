import { useMutation } from '@tanstack/react-query'
import { deviceApi } from '@/api/client'
import { unwrap } from '@/api/errors'
import type { components } from '@/api/schema'
import { useSignedIn } from '@/modules/auth/use-signed-in'
import { waitingSignUp } from './waiting-sign-up'

export function useSignUp() {
  const onSignedIn = useSignedIn()
  return useMutation({
    mutationFn: (body: components['schemas']['SignUpRequest']) =>
      unwrap(deviceApi.POST('/sign-up', { body })),
    onSuccess: (result, { name }) => {
      if (result.status === 'signed_in') onSignedIn(result)
      else waitingSignUp.save({ signUpId: result.sign_up_id, name, email: result.email })
    },
  })
}

export function useConfirmSignUp(signUpId: string) {
  const onSignedIn = useSignedIn()
  return useMutation({
    mutationFn: (code: string) =>
      unwrap(deviceApi.POST('/sign-up/confirm', { body: { sign_up_id: signUpId, code } })),
    onSuccess: onSignedIn,
  })
}

/** Sends another code for a sign-up, to the same address or to a corrected one. */
export function useSendSignUpCode(signUpId: string) {
  return useMutation({
    mutationFn: (email?: string) =>
      unwrap(deviceApi.POST('/sign-up/code', { body: { sign_up_id: signUpId, email } })),
  })
}
