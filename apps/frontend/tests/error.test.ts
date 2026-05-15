import { describe, it, expect } from 'vitest'
import { extractErrorMessage } from '../app/utils/error'

const FALLBACK = 'fallback message'

describe('extractErrorMessage', () => {
  it('returns the fallback for null/undefined', () => {
    expect(extractErrorMessage(null, FALLBACK)).toBe(FALLBACK)
    expect(extractErrorMessage(undefined, FALLBACK)).toBe(FALLBACK)
  })

  it('returns the string itself when given a plain string', () => {
    expect(extractErrorMessage('boom', FALLBACK)).toBe('boom')
  })

  it('extracts the first VineJS error from the Tuyau response body', () => {
    const error = {
      response: {
        errors: [
          { message: 'email is required', field: 'email', rule: 'required' },
          { message: 'password too short', field: 'password', rule: 'minLength' },
        ],
      },
    }
    expect(extractErrorMessage(error, FALLBACK)).toBe('email is required')
  })

  it('extracts an E_HTTP_EXCEPTION-style single error from response.errors', () => {
    const error = {
      response: {
        errors: [{ message: 'Current password is incorrect' }],
      },
    }
    expect(extractErrorMessage(error, FALLBACK)).toBe('Current password is incorrect')
  })

  it('extracts a generic message field from response', () => {
    const error = { response: { message: 'service unavailable' } }
    expect(extractErrorMessage(error, FALLBACK)).toBe('service unavailable')
  })

  it('unwraps an ApiSerializer-shaped body nested under data', () => {
    const error = { response: { data: { message: 'wrapped message' } } }
    expect(extractErrorMessage(error, FALLBACK)).toBe('wrapped message')
  })

  it('falls through to ofetch-style data property when response is empty', () => {
    const error = { data: { message: 'from data' } }
    expect(extractErrorMessage(error, FALLBACK)).toBe('from data')
  })

  it('falls back to error.message when an Error instance is passed and no body matches', () => {
    expect(extractErrorMessage(new Error('boom'), FALLBACK)).toBe('boom')
  })

  it('returns the fallback when the body has no recognisable message', () => {
    expect(extractErrorMessage({ response: { unrelated: true } }, FALLBACK)).toBe(FALLBACK)
  })

  it('ignores empty/whitespace-only message strings', () => {
    expect(
      extractErrorMessage({ response: { message: '   ' } }, FALLBACK),
    ).toBe(FALLBACK)
  })

  it('ignores empty errors array', () => {
    expect(extractErrorMessage({ response: { errors: [] } }, FALLBACK)).toBe(FALLBACK)
  })

  it('stops recursing past the depth limit instead of looping forever', () => {
    // Build a 5-deep nested data wrapper — deeper than the depth=3 cap.
    const deep = {
      response: {
        data: { data: { data: { data: { data: { message: 'deep down' } } } } },
      },
    }
    expect(extractErrorMessage(deep, FALLBACK)).toBe(FALLBACK)
  })

  it('first non-empty candidate wins over later ones', () => {
    const error = {
      response: { message: 'from response' },
      data: { message: 'from data' },
    }
    expect(extractErrorMessage(error, FALLBACK)).toBe('from response')
  })
})
