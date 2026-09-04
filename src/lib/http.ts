import { MOCK_ENABLED, MockError, mockResponse } from './mock'

// A thin wrapper over fetch. Auth is a server-issued cookie (SetAuthClaimsInCookie
// on the API side), never a bearer token, so every call must send credentials.

export interface ApiError {
  code: string
  description: string
}

export interface ApiResult {
  succeeded: boolean
  errors?: ApiError[]
}

/** Thrown for any non-2xx response, carrying the API's own error payload. */
export class HttpError extends Error {
  readonly status: number
  readonly body: ApiResult | undefined

  constructor(status: number, body: ApiResult | undefined) {
    super(body?.errors?.[0]?.description ?? `Request failed with status ${status}`)
    this.name = 'HttpError'
    this.status = status
    this.body = body
  }

  /** e.g. 'InvalidLogin', 'EmailNotConfirmed', 'AccountNotActive'. */
  get code(): string | undefined {
    return this.body?.errors?.[0]?.code
  }
}

/** Set by the auth provider so a 401 anywhere can drop the local session. */
let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler
}

type Query = Record<string, string | number | boolean | null | undefined>

function buildUrl(path: string, query?: Query): string {
  if (!query) return path
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}

async function request<T>(
  method: string,
  path: string,
  options: { body?: unknown; query?: Query } = {},
): Promise<T> {
  // Demo mode short-circuits before any network call. Off unless the build was
  // made with NEXT_PUBLIC_MOCK_API=1.
  if (MOCK_ENABLED) {
    const stringQuery = options.query
      ? Object.fromEntries(
          Object.entries(options.query)
            .filter(([, v]) => v !== undefined && v !== null)
            .map(([k, v]) => [k, String(v)]),
        )
      : undefined

    try {
      const mocked = mockResponse(method, path, options.body, stringQuery)
      if (mocked !== undefined) {
        // A tick of latency keeps loading states visible, as with a real API.
        await new Promise((resolve) => setTimeout(resolve, 120))
        return mocked as T
      }
    } catch (e) {
      if (e instanceof MockError) throw new HttpError(e.status, e.payload)
      throw e
    }
  }

  const response = await fetch(buildUrl(path, options.query), {
    method,
    credentials: 'include',
    headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })

  if (response.status === 401) onUnauthorized?.()

  // Some endpoints answer 204, and error pages are not always JSON.
  const text = await response.text()
  const parsed = text ? (safeParse(text) as T) : (undefined as T)

  if (!response.ok) {
    throw new HttpError(response.status, parsed as ApiResult | undefined)
  }

  return parsed
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

export const http = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
  post: <T>(path: string, body?: unknown, query?: Query) =>
    request<T>('POST', path, { body, query }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body }),
  del: <T>(path: string, query?: Query) => request<T>('DELETE', path, { query }),
}

export function errorCode(error: unknown): string | undefined {
  return error instanceof HttpError ? error.code : undefined
}

export function errorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof HttpError) {
    const description = error.body?.errors?.[0]?.description
    if (description) return description
  }
  return fallback
}
