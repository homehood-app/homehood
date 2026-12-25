import { useQueryClient } from '@tanstack/react-query'
import type { components } from '@/api/schema'
import { accountQuery } from '@/modules/accounts/queries'
import { waitingSignUp } from '@/modules/auth/sign-up/waiting-sign-up'
import { startSession } from '@/session/store'

/** What happens when the API signs this device in: the router then leaves the signed-out pages. */
export function useSignedIn() {
  const queryClient = useQueryClient()
  return (signedIn: components['schemas']['SignedInResource']) => {
    waitingSignUp.clear()
    startSession(signedIn)
    queryClient.setQueryData(accountQuery.queryKey, signedIn.account)
  }
}
