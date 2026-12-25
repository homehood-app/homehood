import * as z from 'zod'
import { problem } from '@/lib/forms'

/** The limits of the API, which checks everything again. */
const EMAIL_MAX = 254
const PASSWORD_MAX = 256

export const passwordTooLong = problem('passwordTooLong', { max: PASSWORD_MAX })

/** What the forms check before sending. The messages are for `describeProblem`. */
export const accountFields = {
  email: z
    .string()
    .trim()
    .min(1, problem('emailRequired'))
    .max(EMAIL_MAX, problem('emailInvalid'))
    .regex(z.regexes.unicodeEmail, problem('emailInvalid')),
  // A short one is just wrong, and the API says so without telling which part is.
  password: z.string().min(1, problem('passwordRequired')),
}
