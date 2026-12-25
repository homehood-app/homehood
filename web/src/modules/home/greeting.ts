/** Which greeting fits the time on the device. */
export function greetingAt(time: Date): 'morning' | 'afternoon' | 'evening' {
  const hour = time.getHours()
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 18) return 'afternoon'
  return 'evening'
}

/** The date, such as "Quinta-feira, 24 de dezembro", or with "de 2026" as well. */
export function describeToday(
  time: Date,
  language: string,
  { withYear }: { withYear: boolean },
): string {
  const date = new Intl.DateTimeFormat(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: withYear ? 'numeric' : undefined,
  }).format(time)
  // Portuguese writes the days in lower case, and here one starts the line.
  return date.charAt(0).toLocaleUpperCase(language) + date.slice(1)
}
