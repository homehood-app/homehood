import type { TFunction } from 'i18next'
import { ApiError } from '@/api/errors'

/**
 * Says what happened and what to do. The API writes its errors in the language of the app, so only
 * what does not come from it has a text here.
 *
 * It is null when the person changed the language after the error: its text is in the other one,
 * and only asking again would translate it.
 */
export function describeError(error: unknown, t: TFunction, language: string): string | null {
  if (!(error instanceof ApiError)) return t('errors.network')
  if (!error.explanation) return t('errors.unexpected')
  return isInAnotherLanguage(error, language) ? null : error.explanation.text
}

export function isInAnotherLanguage(error: unknown, language: string): boolean {
  return (
    error instanceof ApiError &&
    error.explanation !== undefined &&
    // The app is in `pt-BR`, and the API answers in `pt`.
    error.explanation.language !== language.split('-')[0]
  )
}
