import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, type UseFormReturn } from 'react-hook-form'
import * as z from 'zod'
import { problem, refusedFields } from '@/lib/forms'
import { accountFields, passwordTooLong } from '@/modules/accounts/fields'
import { isWrongPassword } from './errors'

type Values = { password: string }
export type PasswordForm = UseFormReturn<Values>

/** The form where the holder of an account gives its password. `send` fails with the API's error. */
export function usePasswordProof(send: (password: string) => Promise<unknown>) {
  const form = useForm<Values>({
    resolver: zodResolver(z.object({ password: accountFields.password })),
    defaultValues: { password: '' },
  })
  const submit = form.handleSubmit(async ({ password }) => {
    try {
      await send(password)
    } catch (error) {
      const message = isWrongPassword(error)
        ? problem('passwordWrong')
        : refusedFields(error, ['password']).length > 0 && passwordTooLong
      if (message) form.setError('password', { type: 'api', message }, { shouldFocus: true })
    }
  })
  return { form, submit }
}
