import type { TFunction } from 'i18next'
import type { FieldError, FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/api/errors'
import type { Translation } from '@/i18n/translation'

type ProblemName = keyof Translation['fields']
type Values = Record<string, number>

/**
 * What is wrong with a field: a text of `fields`, with the numbers it needs. A form keeps this as
 * the message of the error, and `describeProblem` turns it into text.
 */
export function problem(name: ProblemName, values: Values = {}): string {
  return JSON.stringify([name, values])
}

/**
 * The text for what is wrong with a field. A form keeps only the name of the problem, so the
 * text changes with the language.
 */
export function describeProblem(t: TFunction, error: FieldError | undefined): string | undefined {
  if (!error?.message) return undefined
  const [name, values] = JSON.parse(error.message) as [ProblemName, Values]
  return t(`fields.${name}`, values)
}

/** Counts characters as a person does, and as the API does: an emoji is one, not two. */
export const count = (text: string) => [...text].length

/** Which of these fields the API refused. */
export function refusedFields<Name extends string>(error: unknown, names: Name[]): Name[] {
  return error instanceof ApiError ? names.filter((name) => error.fields.includes(name)) : []
}

/** Shows the fields the API refused, and focuses the first. */
export function showRefusedFields<Form extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<Form>,
  problems: Partial<Record<Path<Form>, string>>,
) {
  refusedFields(error, Object.keys(problems) as Path<Form>[]).forEach((field, index) => {
    setError(field, { type: 'api', message: problems[field] }, { shouldFocus: index === 0 })
  })
}
