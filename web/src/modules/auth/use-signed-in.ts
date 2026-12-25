import { useQueryClient } from '@tanstack/react-query'
import type { components } from '@/api/schema'
import { accountQuery } from '@/modules/accounts/queries'
import { waitingSignUp } from '@/modules/auth/sign-up/waiting-sign-up'
import { startSession } from '@/session/store'

/**
 * Puts in use the account that the API answered with, because somebody signed in to it or picked it
 * from the ones of the device. The router then leaves the page that led to it.
 */
export function useSignedIn() {
  const queryClient = useQueryClient()
  return (signedIn: components['schemas']['SignedInResource']) => {
    waitingSignUp.clear()
    startSession(signedIn)
    queryClient.setQueryData(accountQuery.queryKey, signedIn.account)
  }
}
