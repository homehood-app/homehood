import * as z from 'zod'
import { count, problem } from '@/lib/forms'

/** The limits of the API, which checks everything again. */
const NAME_MAX = 100
const EMAIL_MAX = 254
export const PASSWORD_MIN = 8
const PASSWORD_MAX = 256

export const passwordTooLong = problem('passwordTooLong', { max: PASSWORD_MAX })

/** What the forms check before sending. The messages are for `describeProblem`. */
export const accountFields = {
  name: z
    .string()
    .trim()
    .min(1, problem('nameRequired'))
    .refine((name) => count(name) <= NAME_MAX, problem('nameTooLong', { max: NAME_MAX })),
  email: z
    .string()
    .trim()
    .min(1, problem('emailRequired'))
    .max(EMAIL_MAX, problem('emailInvalid'))
    .regex(z.regexes.unicodeEmail, problem('emailInvalid')),
  newPassword: z
    .string()
    .min(1, problem('passwordRequired'))
    .refine(
      (password) => count(password) >= PASSWORD_MIN,
      problem('passwordTooShort', { min: PASSWORD_MIN }),
    )
    .refine((password) => count(password) <= PASSWORD_MAX, passwordTooLong),
  // A short one is just wrong, and the API says so without telling which part is.
  password: z.string().min(1, problem('passwordRequired')),
}
