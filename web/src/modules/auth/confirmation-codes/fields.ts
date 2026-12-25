import * as z from 'zod'
import { problem } from '@/lib/forms'

export const CODE_LENGTH = 6

export const codeField = z
  .string()
  .length(CODE_LENGTH, problem('codeInvalid', { length: CODE_LENGTH }))
