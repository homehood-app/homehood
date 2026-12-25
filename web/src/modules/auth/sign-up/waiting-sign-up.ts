import * as z from 'zod'
import { waitingCode } from '@/modules/auth/confirmation-codes/waiting-code'

/** A sign-up whose address is not confirmed yet. There is no account until it is. */
export const waitingSignUp = waitingCode(
  'homehood.waiting-sign-up',
  z.object({ signUpId: z.uuid(), name: z.string(), email: z.string() }),
)
