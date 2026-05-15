import vine from '@vinejs/vine'

/**
 * Shared rules for email and password.
 */
const email = () => vine.string().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(72)

/**
 * Validator to use when performing self-signup
 */
export const signupValidator = vine.create({
  fullName: vine.string().maxLength(120).nullable(),
  email: email().unique({ table: 'users', column: 'email' }),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

/**
 * Validator to use before validating user credentials
 * during login
 */
export const loginValidator = vine.create({
  email: email(),
  password: vine.string(),
})

/**
 * Validator for Google OAuth: accepts the ID token (credential)
 * returned by Google Identity Services, which the backend verifies
 * against Google's public JWKS.
 */
export const googleAuthValidator = vine.create({
  credential: vine.string().maxLength(4096),
})

/**
 * Validator for updating the authenticated user's profile.
 */
export const updateProfileValidator = vine.create({
  fullName: vine.string().maxLength(120).nullable(),
})

/**
 * Validator for changing the authenticated user's password.
 * `currentPassword` is required when the account already has one;
 * OAuth-only users setting a password for the first time may omit it.
 */
export const updatePasswordValidator = vine.create({
  currentPassword: vine.string().optional(),
  newPassword: password(),
  newPasswordConfirmation: password().sameAs('newPassword'),
})

/**
 * Validator for requesting a password reset email.
 */
export const forgotPasswordValidator = vine.create({
  email: email(),
})

/**
 * Validator for completing a password reset with a token.
 */
export const resetPasswordValidator = vine.create({
  token: vine.string(),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

/**
 * Validator for starting an email change (sends confirmation link
 * to the new address; does NOT change email until confirmed).
 */
export const requestEmailChangeValidator = vine.create({
  email: email().unique({ table: 'users', column: 'email' }),
  currentPassword: vine.string().optional(),
})

/**
 * Validator for confirming an email change via token.
 */
export const confirmEmailChangeValidator = vine.create({
  token: vine.string(),
})

/**
 * Validator for deleting the authenticated account.
 */
export const deleteAccountValidator = vine.create({
  currentPassword: vine.string().optional(),
})
