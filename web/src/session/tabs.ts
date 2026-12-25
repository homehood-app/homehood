/**
 * What the tabs of this browser tell each other about the key of an account with a PIN. Nothing of
 * it is stored: a message reaches only the tabs that are open, and only on this address.
 */
import * as z from 'zod'

const CHANNEL = 'homehood.pin-key'

const messageSchema = z.discriminatedUnion('type', [
  /** Does any tab have the account open? */
  z.object({ type: z.literal('ask'), sessionId: z.uuid() }),
  /** The answer, and what a tab says when somebody opens the account in it. */
  z.object({ type: z.literal('open'), sessionId: z.uuid(), key: z.string() }),
  /** This key opens nothing anymore. */
  z.object({ type: z.literal('closed'), sessionId: z.uuid(), key: z.string() }),
])
export type TabMessage = z.infer<typeof messageSchema>

let channel: BroadcastChannel | undefined

/** Says something to the other tabs. False when this tab cannot, because the browser is old. */
export function tellTabs(message: TabMessage): boolean {
  channel?.postMessage(message)
  return channel !== undefined
}

export function followTabs(onMessage: (message: TabMessage) => void) {
  if (typeof BroadcastChannel === 'undefined') return () => {}
  const opened = new BroadcastChannel(CHANNEL)
  channel = opened
  opened.onmessage = (event) => {
    const message = messageSchema.safeParse(event.data)
    if (message.success) onMessage(message.data)
  }
  return () => {
    opened.close()
    if (channel === opened) channel = undefined
  }
}
