import {
  faDesktop,
  faMobileScreenButton,
  faTabletScreenButton,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons'
import type { TFunction } from 'i18next'

// The order matters: most browsers also say they are Chrome or Safari, and Android says Linux.
const BROWSERS: [RegExp, string][] = [
  [/\bEdg(e|A|iOS)?\//, 'Edge'],
  [/\b(OPR|Opera|OPiOS)\//, 'Opera'],
  [/\bSamsungBrowser\//, 'Samsung Internet'],
  [/\b(Firefox|FxiOS)\//, 'Firefox'],
  [/\b(Chrome|CriOS|Chromium)\//, 'Chrome'],
  [/\bSafari\//, 'Safari'],
]
const SYSTEMS: [RegExp, string, IconDefinition][] = [
  [/\biPhone\b/, 'iPhone', faMobileScreenButton],
  [/\biPad\b/, 'iPad', faTabletScreenButton],
  [/\bAndroid\b.*\bMobile\b/, 'Android', faMobileScreenButton],
  [/\bAndroid\b/, 'Android', faTabletScreenButton],
  [/\bCrOS\b/, 'ChromeOS', faDesktop],
  [/\bWindows\b/, 'Windows', faDesktop],
  // An iPad says it is a Mac, and nothing in what it sends tells them apart.
  [/\bMacintosh\b/, 'Mac', faDesktop],
  [/\bLinux\b/, 'Linux', faDesktop],
]

/** Gives a device a name people recognize, such as "Chrome on Linux". */
export function describeDevice(
  userAgent: string | null,
  t: TFunction,
): { name: string; icon: IconDefinition } {
  const browser = BROWSERS.find(([pattern]) => pattern.test(userAgent ?? ''))?.[1]
  const [, system, icon] = SYSTEMS.find(([pattern]) => pattern.test(userAgent ?? '')) ?? []
  const name =
    browser && system
      ? t('account.device', { browser, system })
      : (browser ?? system ?? t('account.unknownDevice'))
  return { name, icon: icon ?? faDesktop }
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** Says when a device was last used. The API knows it only to about 10 minutes. */
export function describeLastUse(
  lastUsedAt: string,
  t: TFunction,
  language: string,
  now = new Date(),
): string {
  const date = new Date(lastUsedAt)
  const elapsed = now.getTime() - date.getTime()
  if (elapsed < 15 * MINUTE) return t('account.usedRecently')

  if (elapsed < 7 * DAY) {
    const [size, unit] =
      elapsed < HOUR
        ? ([MINUTE, 'minute'] as const)
        : elapsed < DAY
          ? ([HOUR, 'hour'] as const)
          : ([DAY, 'day'] as const)
    const ago = new Intl.RelativeTimeFormat(language).format(-Math.floor(elapsed / size), unit)
    return t('account.usedAgo', { ago })
  }
  return t('account.usedOn', {
    date: new Intl.DateTimeFormat(language, {
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    }).format(date),
  })
}
