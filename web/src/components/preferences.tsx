import {
  faCheck,
  faChevronDown,
  faLanguage,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  chooseLanguage,
  LANGUAGE_CHOICES,
  LANGUAGE_NAMES,
  useLanguageChoice,
  type Language,
  type LanguageChoice,
} from '@/i18n'
import { THEME_ICONS } from '@/theme/icons'
import { chooseTheme, THEMES, useTheme, type Theme } from '@/theme/theme'
import { Icon } from './Icon'
import { Button } from './ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItemIndicator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

/*
 * The language and the theme belong to the device, so a person chooses them before signing in
 * too. The buttons are for the pages of whoever is signed out. For the others, see `UserMenu`.
 */

export function LanguageButton() {
  const { t, i18n } = useTranslation()
  const name = LANGUAGE_NAMES[i18n.language as Language]
  return (
    <PreferenceButton
      icon={faLanguage}
      label={name}
      description={`${t('preferences.language')}, ${name}`}
    >
      <LanguageOptions />
    </PreferenceButton>
  )
}

export function ThemeButton() {
  const { t } = useTranslation()
  const chosen = useTheme()
  const name = t(`preferences.themes.${chosen}`)
  return (
    <PreferenceButton
      icon={THEME_ICONS[chosen]}
      label={name}
      description={`${t('preferences.theme')}, ${name}`}
    >
      <ThemeOptions />
    </PreferenceButton>
  )
}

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

/** Below 1024px it is only its icon. */
function PreferenceButton({
  icon,
  label,
  description,
  children,
}: {
  icon: IconDefinition
  label: string
  /** Its name for screen readers, which says what the label is about. */
  description: string
  children: ReactNode
}) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          aria-label={description}
          className="w-11 px-0 text-sm font-medium text-muted-foreground data-[state=open]:bg-accent lg:w-auto lg:px-3"
        >
          <Icon icon={icon} className="size-4.5 lg:size-4" />
          <span className="hidden lg:inline">{label}</span>
          <Icon icon={faChevronDown} className="hidden size-2.5 lg:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-50">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
