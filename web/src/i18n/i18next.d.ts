import 'i18next'
import type { Translation } from './translation'

// Makes TypeScript refuse a key that does not exist.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: Translation }
  }
}
