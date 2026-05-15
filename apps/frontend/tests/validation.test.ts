import { describe, it, expect } from 'vitest'
import { validatePasswordRules } from '../app/utils/validation'

const passthroughT = (key: string) => key

describe('validatePasswordRules', () => {
  it('returns null when password and confirmation match and length is sufficient', () => {
    expect(validatePasswordRules('password123', 'password123', passthroughT)).toBeNull()
  })

  it('flags mismatch before length so the user sees the more specific error first', () => {
    // Both short AND mismatched — match is reported, not length.
    expect(validatePasswordRules('short', 'shorter', passthroughT)).toBe('auth.passwordsDontMatch')
  })

  it('flags too-short password when match is fine', () => {
    expect(validatePasswordRules('short', 'short', passthroughT)).toBe('auth.passwordTooShort')
  })

  it('treats exactly 8 characters as long enough', () => {
    expect(validatePasswordRules('12345678', '12345678', passthroughT)).toBeNull()
  })

  it('treats exactly 7 characters as too short', () => {
    expect(validatePasswordRules('1234567', '1234567', passthroughT)).toBe('auth.passwordTooShort')
  })

  it('treats two empty strings as a match but too short', () => {
    expect(validatePasswordRules('', '', passthroughT)).toBe('auth.passwordTooShort')
  })

  it('forwards the t function output verbatim', () => {
    const captured: string[] = []
    const captureT = (key: string) => {
      captured.push(key)
      return `localised: ${key}`
    }

    expect(validatePasswordRules('a', 'b', captureT)).toBe('localised: auth.passwordsDontMatch')
    expect(captured).toEqual(['auth.passwordsDontMatch'])
  })
})
