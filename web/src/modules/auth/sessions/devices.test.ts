import { beforeEach, describe, expect, it } from 'vitest'
import { i18n } from '@/i18n'
import { describeDevice, describeLastUse } from './devices'

const WEBKIT = 'AppleWebKit/537.36 (KHTML, like Gecko)'

describe('describeDevice', () => {
  beforeEach(() => i18n.changeLanguage('en'))

  it.each([
    [`Mozilla/5.0 (X11; Linux x86_64) ${WEBKIT} Chrome/149.0.0.0 Safari/537.36`, 'Chrome on Linux'],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:148.0) Gecko/20100101 Firefox/148.0', 'Firefox on Linux'],
    [
      `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${WEBKIT} Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0`,
      'Edge on Windows',
    ],
    [
      `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${WEBKIT} Chrome/149.0.0.0 Safari/537.36 OPR/130.0.0.0`,
      'Opera on Windows',
    ],
    [
      `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${WEBKIT} Version/26.1 Safari/605.1.15`,
      'Safari on Mac',
    ],
    [
      `Mozilla/5.0 (Linux; Android 10; K) ${WEBKIT} Chrome/149.0.0.0 Mobile Safari/537.36`,
      'Chrome on Android',
    ],
    [
      `Mozilla/5.0 (Linux; Android 10; K) ${WEBKIT} SamsungBrowser/30.0 Chrome/140.0.0.0 Mobile Safari/537.36`,
      'Samsung Internet on Android',
    ],
    [
      `Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) ${WEBKIT} CriOS/149.0.0.0 Mobile/15E148 Safari/604.1`,
      'Chrome on iPhone',
    ],
    ['curl/8.17.0', 'Unknown device'],
    [null, 'Unknown device'],
  ])('%s', (userAgent, name) => {
    expect(describeDevice(userAgent, i18n.t).name).toBe(name)
  })
})

describe('describeLastUse', () => {
  const now = new Date('2026-12-24T12:00:00Z')

  it.each([
    ['2026-12-24T11:55:00Z', 'Usado há poucos minutos', 'Used a few minutes ago'],
    ['2026-12-24T11:30:00Z', 'Usado há 30 minutos', 'Used 30 minutes ago'],
    ['2026-12-24T10:00:00Z', 'Usado há 2 horas', 'Used 2 hours ago'],
    ['2026-12-23T11:00:00Z', 'Usado há 1 dia', 'Used 1 day ago'],
    ['2026-12-12T12:00:00Z', 'Usado em 12 de dez.', 'Used on Dec 12'],
    ['2025-12-12T12:00:00Z', 'Usado em 12 de dez. de 2025', 'Used on Dec 12, 2025'],
  ])('%s', async (lastUsedAt, portuguese, english) => {
    await i18n.changeLanguage('pt-BR')
    expect(describeLastUse(lastUsedAt, i18n.t, 'pt-BR', now)).toBe(portuguese)
    await i18n.changeLanguage('en')
    expect(describeLastUse(lastUsedAt, i18n.t, 'en', now)).toBe(english)
  })
})
