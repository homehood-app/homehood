import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { needsNoConfirmation, useSendEmailCode } from './queries'

/** Asks to confirm the address of the account, and sends the code. */
export function ConfirmEmailNotice({ email }: { email: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const send = useSendEmailCode()
  return (
    <>
      <Alert variant="warning">
        {/* The button goes under the text when there is no room beside it. */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="min-w-0 flex-[1_1_240px]">
            <p className="font-semibold">{t('home.confirmTitle')}</p>
            <p>{t('home.confirmText', { email })}</p>
          </div>
          <Button
            variant="alert"
            isPending={send.isPending}
            onClick={() =>
              send.mutate(undefined, {
                onSuccess: () => void navigate({ to: '/account/confirm-email' }),
              })
            }
          >
            {t('home.confirmSubmit')}
          </Button>
        </div>
      </Alert>
      {!needsNoConfirmation(send.error) && <ErrorAlert error={send.error} />}
    </>
  )
}
