/**
 * Client-side password rules shared by signup, reset, and password-change flows.
 * Backend rules live in `apps/backend/app/validators/user.ts` and are authoritative —
 * this exists purely to give immediate feedback before hitting the network.
 */
export function validatePasswordRules(
  password: string,
  confirmation: string,
  t: (key: string) => string,
): string | null {
  if (password !== confirmation) return t('auth.passwordsDontMatch')
  if (password.length < 8) return t('auth.passwordTooShort')
  return null
}
