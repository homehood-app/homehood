import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { ApiError, unwrap } from '@/api/errors'
import { accountQuery } from '@/modules/accounts/queries'
import { currentSession } from '@/session/store'
import { waitingAccount } from './waiting-account'

/** Sends a code to the address of the account in use. */
export function useSendEmailCode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(api.POST('/account/email-confirmation/code')),
    onSuccess: ({ email }) => {
      const session = currentSession()
      if (session) waitingAccount.save({ accountId: session.accountId, email })
    },
    // The notice may be old: the address was confirmed on another device, for example.
    onError: (error) => {
      if (needsNoConfirmation(error)) return queryClient.invalidateQueries(accountQuery)
    },
  })
}

export function useConfirmEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (code: string) => {
      try {
        return await unwrap(api.POST('/account/email-confirmation', { body: { code } }))
      } catch (error) {
        if (needsNoConfirmation(error)) return unwrap(api.GET('/account'))
        throw error
      }
    },
    onSuccess: (account) => {
      waitingAccount.clear()
      // Another account may have come into use while the answer was on its way.
      if (account.id !== currentSession()?.accountId) return
      queryClient.setQueryData(accountQuery.queryKey, account)
    },
  })
}

export function needsNoConfirmation(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === 'email_already_confirmed' || error.code === 'email_confirmation_off')
  )
}
