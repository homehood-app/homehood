import * as z from 'zod'

const bodySchema = z.object({
  error: z.object({ code: z.string(), message: z.string(), details: z.unknown() }),
})
const fieldsSchema = z.array(z.object({ field: z.string(), code: z.string() }))

type ApiErrorFields = {
  status: number
  code: string
  explanation?: Explanation
  fields?: string[]
}

/** What the API wrote for the person to read, and in which language, such as `pt`. */
type Explanation = { text: string; language: string }

/** An error the API answered with. When it cannot be reached, `fetch` throws a TypeError. */
export class ApiError extends Error {
  readonly status: number
  /** Says exactly what happened, such as `email_in_use`. */
  readonly code: string
  /** Missing when something else answered, such as a proxy in front of the API. */
  readonly explanation: Explanation | undefined
  /** The names of the fields the API refused. */
  readonly fields: string[]

  constructor({ status, code, explanation, fields = [] }: ApiErrorFields) {
    super(`The API answered ${status} ${code}`)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.explanation = explanation
    this.fields = fields
  }
}

function toApiError(response: Response, body: unknown): ApiError {
  const parsed = bodySchema.safeParse(body)
  const fields = parsed.success ? fieldsSchema.safeParse(parsed.data.error.details) : null
  return new ApiError({
    status: response.status,
    code: parsed.success ? parsed.data.error.code : 'unknown',
    explanation: parsed.success
      ? {
          text: parsed.data.error.message,
          language: response.headers.get('Content-Language') ?? '',
        }
      : undefined,
    fields: fields?.success ? fields.data.map(({ field }) => field) : [],
  })
}

export async function errorFrom(response: Response): Promise<ApiError> {
  return toApiError(response, await response.json().catch(() => null))
}

type Result<Data> = { data?: Data; error?: unknown; response: Response }

/** Gives the data of a call to `api`, or throws an ApiError. */
export async function unwrap<Data>(call: Promise<Result<Data>>): Promise<Data> {
  const { data, error, response } = await call
  if (!response.ok) throw toApiError(response, error)
  return data as Data
}
