import { expect, it } from 'vitest'
import { describeToday, greetingAt } from './greeting'

it.each([
  ['04:59', 'evening'],
  ['05:00', 'morning'],
  ['11:59', 'morning'],
  ['12:00', 'afternoon'],
  ['17:59', 'afternoon'],
  ['18:00', 'evening'],
  ['00:00', 'evening'],
])('greets at %s as in the %s', (time, greeting) => {
  expect(greetingAt(new Date(`2026-12-24T${time}`))).toBe(greeting)
})

it('says the date in the language of the app', () => {
  const day = new Date(2026, 11, 24)
  const full = { withYear: true }
  expect(describeToday(day, 'pt-BR', full)).toBe('Quinta-feira, 24 de dezembro de 2026')
  expect(describeToday(day, 'en', full)).toBe('Thursday, December 24, 2026')
  expect(describeToday(day, 'pt-BR', { withYear: false })).toBe('Quinta-feira, 24 de dezembro')
})
