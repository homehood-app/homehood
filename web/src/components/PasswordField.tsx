import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from './Icon'
import { TextField, type TextFieldProps } from './TextField'
import { Button } from './ui/button'

export function PasswordField(props: Omit<TextFieldProps, 'type' | 'end'>) {
  const { t } = useTranslation()
  const [isShown, setIsShown] = useState(false)
  return (
    <TextField
      {...props}
      type={isShown ? 'text' : 'password'}
      // While it shows, it is still a password: nothing should correct it or learn it.
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      end={
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground"
          aria-label={isShown ? t('fields.hidePassword') : t('fields.showPassword')}
          onClick={() => setIsShown(!isShown)}
        >
          <Icon icon={isShown ? faEyeSlash : faEye} />
        </Button>
      }
    />
  )
}
