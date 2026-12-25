import type * as z from 'zod'
import { tabStorage } from '@/lib/storage'

/**
 * Keeps what a code page needs to go on after a reload. It stays in this tab only, and never holds
 * the password: the API already has it.
 */
export function waitingCode<Value>(key: string, schema: z.ZodType<Value>) {
  // Also in memory, for a browser that blocks storage.
  let current: Value | null = null
  return {
    save(value: Value) {
      current = value
      tabStorage.write(key, JSON.stringify(value))
    },
    read(): Value | null {
      try {
        const parsed = schema.safeParse(JSON.parse(tabStorage.read(key) ?? 'null'))
        return parsed.success ? parsed.data : current
      } catch {
        return current
      }
    },
    clear() {
      current = null
      tabStorage.remove(key)
    },
  }
}
