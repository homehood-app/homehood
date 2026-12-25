import * as z from 'zod'
import { waitingCode } from '@/modules/auth/confirmation-codes/waiting-code'

/** An account that asked for a code to confirm its address. */
export const waitingAccount = waitingCode(
  'homehood.waiting-account',
  z.object({ accountId: z.uuid(), email: z.string() }),
)
