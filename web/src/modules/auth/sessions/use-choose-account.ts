import { useNavigate } from '@tanstack/react-router'
import type { components } from '@/api/schema'
import { isPinRequired, useSwitchAccount } from './queries'

/** Puts an account of this device in use, at once or after asking for its PIN. */
export function useChooseAccount() {
  const navigate = useNavigate()
  const { mutate, variables, isPending, error } = useSwitchAccount()

  function choose(account: components['schemas']['AccountOnDeviceResource']) {
    const sessionId = account.session_id
    const askForPin = () => void navigate({ to: '/open-account/$sessionId', params: { sessionId } })
    if (isPending) return
    if (account.has_pin) return askForPin()
    // Somebody may have turned a PIN on in another tab.
    mutate(sessionId, { onError: (refusal) => isPinRequired(refusal) && askForPin() })
  }

  return {
    choose,
    /** The session that is coming into use. */
    choosing: isPending ? variables : undefined,
    error: isPinRequired(error) ? null : error,
  }
}
