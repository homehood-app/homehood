import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { focusTitle } from '@/lib/focus-title'
import {
  hasRefusedPin,
  openSession,
  refusePin,
  useOpenSession,
  useSessionsOnDevice,
} from '@/session/store'
import { PinDialog } from './PinDialog'

/**
 * Recommends a PIN to an account without one, on a device that has others. The person can refuse
 * it, once for this account on this device.
 */
export function SharedDeviceNotice() {
  const { t } = useTranslation()
  const session = useOpenSession()
  const isShared = useSessionsOnDevice().length > 1
  const [isCreating, setIsCreating] = useState(false)
  const createButton = useRef<HTMLButtonElement>(null)
  const isShown = session && isShared && !session.hasPin && !hasRefusedPin(session.accountId)

  return (
    <>
      {isShown && (
        <Alert variant="warning">
          {/* The buttons go under the text when there is no room beside it. */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="min-w-0 flex-[1_1_240px]">
              <p className="font-semibold">{t('pin.sharedTitle')}</p>
              <p>{t('pin.sharedText')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button ref={createButton} variant="alert" onClick={() => setIsCreating(true)}>
                {t('pin.createTitle')}
              </Button>
              <Button
                variant="alert"
                className="border-transparent"
                onClick={() => {
                  refusePin(session.accountId)
                  focusTitle()
                }}
              >
                {t('pin.notNow')}
              </Button>
            </div>
          </div>
        </Alert>
      )}
      <PinDialog
        action={isCreating ? 'create' : undefined}
        onClose={() => setIsCreating(false)}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          // With a PIN, the notice is gone and its button too.
          if (openSession()?.hasPin) focusTitle()
          else createButton.current?.focus()
        }}
      />
    </>
  )
}
