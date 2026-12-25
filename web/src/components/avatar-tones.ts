const TONES = ['primary', 'accent', 'muted'] as const
export type AvatarTone = (typeof TONES)[number]

/** Another color for each person of a list, by their place in it. */
export function toneAt(index: number): AvatarTone {
  return TONES[index % TONES.length]!
}
