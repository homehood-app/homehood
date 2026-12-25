import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { describeError } from '@/lib/errors'
import { Alert } from './ui/alert'

/**
 * Says what went wrong. The children are what the person can do about it.
 *
 * It goes away when the language changes, rather than stay in the other one.
 */
export function ErrorAlert({ error, children }: { error: unknown; children?: ReactNode }) {
  const { t, i18n } = useTranslation()
  const text = error ? describeError(error, t, i18n.language) : null
  if (!text) return null
  return (
    <Alert variant="error">
      {text}
      {children && <div className="mt-3">{children}</div>}
    </Alert>
  )
}
