import type { components } from '@/api/schema'
import { useSwitchAccount } from './queries'

/** Puts an account of this device in use. */
export function useChooseAccount() {
  const { mutate, variables, isPending, error } = useSwitchAccount()

  function choose(account: components['schemas']['AccountOnDeviceResource']) {
    if (!isPending) mutate(account.session_id)
  }

  return {
    choose,
    /** The session that is coming into use. */
    choosing: isPending ? variables : undefined,
    error,
  }
}
