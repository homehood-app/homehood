import { BackLink } from '@/components/BackLink'
import { useSessionsOnDevice } from '@/session/store'

/** The way back to the accounts of the device, when it has some. */
export function AnotherAccountBackLink() {
  return useSessionsOnDevice().length > 0 && <BackLink to="/choose-account" />
}
