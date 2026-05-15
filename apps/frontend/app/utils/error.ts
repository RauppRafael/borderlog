/**
 * Extract a user-friendly error message from an unknown error.
 *
 * Tuyau exposes the parsed server body directly on `error.response`
 * (see TuyauHTTPError). Adonis serializes errors as one of:
 *
 *   VineJS validation failure  → { errors: [{ message, field, rule }] }
 *   E_HTTP_EXCEPTION (string)  → { errors: [{ message: "..." }] }
 *   Generic                    → { message: "..." }
 *   ApiSerializer wrapper      → { data: { message: "..." } }
 *
 * This walks every candidate container and returns the first non-empty
 * human-readable message it finds.
 */
export function extractErrorMessage(error: unknown, fallback: string): string {
  if (!error) return fallback

  if (typeof error === 'string') return error

  if (isObject(error)) {
    const candidates: unknown[] = [
      'response' in error ? error.response : undefined, // Tuyau parsed body
      'data' in error ? error.data : undefined, // ofetch / axios convention
      'body' in error ? error.body : undefined,
      'cause' in error ? error.cause : undefined,
    ]

    for (const body of candidates) {
      const message = readMessage(body)
      if (message) return message
    }
  }

  if (error instanceof Error) return error.message

  return fallback
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readMessage(body: unknown, depth = 0): string | null {
  if (depth > 3 || !isObject(body)) return null

  if ('errors' in body && Array.isArray(body.errors) && body.errors.length > 0) {
    const first = body.errors[0]
    if (isObject(first) && 'message' in first && typeof first.message === 'string' && first.message.trim().length > 0) {
      return first.message
    }
  }

  if ('message' in body && typeof body.message === 'string' && body.message.trim().length > 0) {
    return body.message
  }

  // Some wrappers (ApiSerializer) nest the real body under `.data`
  if ('data' in body) {
    return readMessage(body.data, depth + 1)
  }

  return null
}
