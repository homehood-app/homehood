/**
 * The key of the account in use, when it has a PIN on this device. The API gives it to whoever
 * opens the account, and asks for it to refresh.
 *
 * It lives as long as the tab: a reload keeps it, and opening Homehood again asks for the PIN.
 */
import * as z from 'zod'
import { tabStorage } from '@/lib/storage'

const KEY = 'homehood.pin-key'

const keptSchema = z.object({ sessionId: z.uuid(), key: z.string() })
type Kept = z.infer<typeof keptSchema>

// Also in memory, for a browser that blocks storage.
let kept = read()

function read(): Kept | null {
  try {
    const parsed = keptSchema.safeParse(JSON.parse(tabStorage.read(KEY) ?? 'null'))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function pinKeyOf(sessionId: string): string | undefined {
  return kept?.sessionId === sessionId ? kept.key : undefined
}

export function keepPinKey(sessionId: string, key: string) {
  kept = { sessionId, key }
  tabStorage.write(KEY, JSON.stringify(kept))
}

/** Forgets the key, unless it is the one of this session. */
export function forgetPinKey({ exceptOf }: { exceptOf?: string | null } = {}) {
  if (!kept || kept.sessionId === exceptOf) return
  kept = null
  tabStorage.remove(KEY)
}
