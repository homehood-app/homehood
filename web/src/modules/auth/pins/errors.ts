import { ApiError } from '@/api/errors'

const hasCode = (error: unknown, code: string) => error instanceof ApiError && error.code === code

export const isWrongPin = (error: unknown) => hasCode(error, 'wrong_pin')
export const isWrongPassword = (error: unknown) => hasCode(error, 'wrong_password')
/** After 5 wrong PINs in a row, only the password works. */
export const isPinBlocked = (error: unknown) => hasCode(error, 'pin_blocked')
