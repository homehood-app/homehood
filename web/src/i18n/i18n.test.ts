import { afterEach, describe, expect, it, vi } from 'vitest'
import { chooseLanguage, followLanguage, i18n, LANGUAGE_KEY, preferredLanguage } from '.'
import { en } from './en'
import { pt } from './pt'

type Texts = { [key: string]: string | Texts }

function texts(tree: Texts, path = ''): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [[path + key, value]] : texts(value, `${path}${key}.`),
  )
}

describe('The languages', () => {
  it('have the same texts, with the same values in them', () => {
    const holes = (text: string) => (text.match(/\{\{\w+\}\}|<\/?\w+>/g) ?? []).sort()
    const portuguese = texts(pt)
    const english = new Map(texts(en))

    expect(portuguese.map(([key]) => key).sort()).toEqual([...english.keys()].sort())
    for (const [key, text] of portuguese) {
      expect(holes(english.get(key)!), key).toEqual(holes(text))
    }
  })

  it.each([...texts(pt), ...texts(en)])('say it calmly: %s', (_key, text) => {
    expect(text.trim()).not.toBe('')
    expect(text).not.toMatch(/!/)
  })

  it.each([
    [['pt-BR', 'en'], 'pt-BR'],
    [['pt-PT'], 'pt-BR'],
    [['en-GB', 'pt-BR'], 'en'],
    [['fr', 'pt'], 'pt-BR'],
    [['fr'], 'en'],
    [[], 'en'],
  ])('come from the device: %j', (preferred, language) => {
    expect(preferredLanguage(preferred)).toBe(language)
  })
})

describe('followLanguage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    chooseLanguage('device')
  })

  it('changes with the device, and says so to the browser', () => {
    const stop = followLanguage()
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['pt-BR'])
    window.dispatchEvent(new Event('languagechange'))
    expect(i18n.t('common.tryAgain')).toBe('Tentar de novo')
    expect(document.documentElement.lang).toBe('pt-BR')

    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US'])
    window.dispatchEvent(new Event('languagechange'))
    expect(i18n.t('common.tryAgain')).toBe('Try again')
    expect(document.documentElement.lang).toBe('en')
    stop()
  })

  it('stays with a choice, whatever the device prefers', () => {
    const stop = followLanguage()
    chooseLanguage('pt-BR')
    window.dispatchEvent(new Event('languagechange'))
    expect(i18n.language).toBe('pt-BR')
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('pt-BR')

    chooseLanguage('device')
    expect(i18n.language).toBe('en')
    expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull()
    stop()
  })

  it('changes in the other tabs too', () => {
    const stop = followLanguage()
    localStorage.setItem(LANGUAGE_KEY, 'pt-BR')
    window.dispatchEvent(new StorageEvent('storage', { key: LANGUAGE_KEY }))
    expect(i18n.language).toBe('pt-BR')
    stop()
  })
})
