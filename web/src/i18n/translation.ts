import type { pt } from './pt'

/** The same keys, with any text. */
type Texts<T> = { [Key in keyof T]: T[Key] extends string ? string : Texts<T[Key]> }

export type Translation = Texts<typeof pt>
