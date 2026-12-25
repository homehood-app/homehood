import { createInstance } from 'i18next'
import { useSyncExternalStore } from 'react'
import { initReactI18next } from 'react-i18next'
import { deviceStorage } from '@/lib/storage'
import { en } from './en'
import { pt } from './pt'

/** The languages of the app, as browsers name them. */
export type Language = 'pt-BR' | 'en'

/** Each one in its own words, so whoever reads it finds it. */
export const LANGUAGE_NAMES: Record<Language, string> = { 'pt-BR': 'Português', en: 'English' }

/** `device` follows the device, and is what applies until the person chooses. */
export const LANGUAGE_CHOICES = ['device', 'pt-BR', 'en'] as const
export type LanguageChoice = (typeof LANGUAGE_CHOICES)[number]

export const LANGUAGE_KEY = 'homehood.language'

/** Finds the language the device prefers. The API does the same for the emails it sends. */
export function preferredLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const language = tag.toLowerCase().split('-')[0]
    if (language === 'pt') return 'pt-BR'
    if (language === 'en') return 'en'
  }
  return 'en'
}

export const i18n = createInstance()

let choice = storedChoice()
const listeners = new Set<() => void>()

function storedChoice(): LanguageChoice {
  const stored = deviceStorage.read(LANGUAGE_KEY)
  return stored === 'pt-BR' || stored === 'en' ? stored : 'device'
}

function chosenLanguage(): Language {
  return choice === 'device' ? preferredLanguage(navigator.languages) : choice
}

function applyChoice(next: LanguageChoice) {
  choice = next
  listeners.forEach((listener) => listener())
  void i18n.changeLanguage(chosenLanguage())
}

function showLanguage(language: string) {
  document.documentElement.lang = language
}
i18n.on('languageChanged', showLanguage)

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, 'pt-BR': { translation: pt } },
  lng: chosenLanguage(),
  fallbackLng: 'en',
  // The texts are already here, so nothing has to wait for them.
  initAsync: false,
  // React already escapes what it shows.
  interpolation: { escapeValue: false },
})
showLanguage(i18n.language)

export function chooseLanguage(next: LanguageChoice) {
  if (next === 'device') deviceStorage.remove(LANGUAGE_KEY)
  else deviceStorage.write(LANGUAGE_KEY, next)
  applyChoice(next)
}

/** Follows the device when its language changes, and the choice made in another tab. */
export function followLanguage() {
  const onDeviceChange = () => applyChoice(choice)
  const onStorage = (event: StorageEvent) => {
    if (event.key === LANGUAGE_KEY || event.key === null) applyChoice(storedChoice())
  }
  window.addEventListener('languagechange', onDeviceChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener('languagechange', onDeviceChange)
    window.removeEventListener('storage', onStorage)
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export function useLanguageChoice(): LanguageChoice {
  return useSyncExternalStore(subscribe, () => choice)
}
