import { faCheck, type IconDefinition } from '@fortawesome/free-solid-svg-icons'
import { useTranslation } from 'react-i18next'
import {
  chooseLanguage,
  LANGUAGE_CHOICES,
  LANGUAGE_NAMES,
  useLanguageChoice,
  type LanguageChoice,
} from '@/i18n'
import { THEME_ICONS } from '@/theme/icons'
import { chooseTheme, THEMES, useTheme, type Theme } from '@/theme/theme'
import { Icon } from './Icon'
import {
  DropdownMenuItemIndicator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from './ui/dropdown-menu'

/* The language and the theme belong to the device. The buttons that open these are in `UserMenu`. */

/** The languages to choose from, for inside a menu. */
export function LanguageOptions() {
  const { t } = useTranslation()
  return (
    <DropdownMenuRadioGroup
      value={useLanguageChoice()}
      onValueChange={(value) => chooseLanguage(value as LanguageChoice)}
    >
      {LANGUAGE_CHOICES.map((choice) => (
        <Option key={choice} value={choice} lang={choice === 'device' ? undefined : choice}>
          {choice === 'device' ? t('preferences.themes.device') : LANGUAGE_NAMES[choice]}
        </Option>
      ))}
    </DropdownMenuRadioGroup>
  )
}

/** The themes to choose from, for inside a menu. */
export function ThemeOptions() {
  const { t } = useTranslation()
  return (
    <DropdownMenuRadioGroup
      value={useTheme()}
      onValueChange={(value) => chooseTheme(value as Theme)}
    >
      {THEMES.map((theme) => (
        <Option key={theme} value={theme} icon={THEME_ICONS[theme]}>
          {t(`preferences.themes.${theme}`)}
        </Option>
      ))}
    </DropdownMenuRadioGroup>
  )
}

function Option({
  value,
  icon,
  lang,
  children,
}: {
  value: string
  icon?: IconDefinition
  lang?: string
  children: string
}) {
  return (
    <DropdownMenuRadioItem value={value} lang={lang}>
      {icon && <Icon icon={icon} className="size-4 text-muted-foreground" />}
      <span className="flex-1">{children}</span>
      <DropdownMenuItemIndicator>
        <Icon icon={faCheck} className="size-3.5 text-primary" />
      </DropdownMenuItemIndicator>
    </DropdownMenuRadioItem>
  )
}
