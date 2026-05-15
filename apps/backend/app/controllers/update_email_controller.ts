import User from '#models/user'
import PendingEmailChange from '#models/pending_email_change'
import UserTransformer from '#transformers/user_transformer'
import EmailChangeConfirmation from '#mails/email_change_confirmation'
import { requestEmailChangeValidator, confirmEmailChangeValidator } from '#validators/user'
import { generateSingleUseToken, hashSingleUseToken } from '#controllers/auth_helpers'
import mail from '@adonisjs/mail/services/main'
import hash from '@adonisjs/core/services/hash'
import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'
import { DateTime } from 'luxon'
import { z } from 'zod'

const TOKEN_TTL_MINUTES = 60

/**
 * Driver-specific shape we expect when a unique-constraint check fails.
 * The MySQL/Postgres/SQLite drivers all surface a string `code` field;
 * zod gives us a runtime check rather than trusting an `as` cast.
 */
const dbErrorSchema = z.object({ code: z.string() })

export default class UpdateEmailController {
  /**
   * Start an email change. Sends a confirmation link to the NEW address;
   * the email does not actually change until the link is clicked.
   */
  async store({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const data = await request.validateUsing(requestEmailChangeValidator)

    // If the user has a password, require it to authorize the change
    const existingPassword = user.password
    if (existingPassword && existingPassword.length > 0) {
      if (!data.currentPassword) {
        throw new errors.E_HTTP_EXCEPTION('Current password is required', { status: 422 })
      }

      const ok = await hash.verify(existingPassword, data.currentPassword)
      if (!ok) {
        throw new errors.E_HTTP_EXCEPTION('Current password is incorrect', { status: 422 })
      }
    }

    if (data.email === user.email) {
      throw new errors.E_HTTP_EXCEPTION('New email matches the current one', { status: 422 })
    }

    // Clear any existing pending change for this user
    await PendingEmailChange.query().where('userId', user.id).delete()

    const { raw, tokenHash } = generateSingleUseToken()

    await PendingEmailChange.create({
      userId: user.id,
      newEmail: data.email,
      tokenHash,
      expiresAt: DateTime.now().plus({ minutes: TOKEN_TTL_MINUTES }),
    })

    const confirmUrl = `${env.get('FRONTEND_URL')}/auth/confirm-email?token=${encodeURIComponent(raw)}`

    await mail.send(
      new EmailChangeConfirmation(
        { newEmail: data.email, currentEmail: user.email, fullName: user.fullName },
        confirmUrl
      )
    )

    return serialize({
      message: `Confirmation link sent to ${data.email}. Click it to finish changing your email.`,
    })
  }

  /**
   * Confirm an email change using the emailed token.
   */
  async update({ request, serialize }: HttpContext) {
    const { token } = await request.validateUsing(confirmEmailChangeValidator)

    const pending = await PendingEmailChange.findBy('tokenHash', hashSingleUseToken(token))
    if (!pending) {
      throw new errors.E_HTTP_EXCEPTION('Invalid or expired confirmation link', { status: 422 })
    }

    if (pending.expiresAt < DateTime.now()) {
      await pending.delete()
      throw new errors.E_HTTP_EXCEPTION('Invalid or expired confirmation link', { status: 422 })
    }

    const user = await User.findOrFail(pending.userId)
    user.email = pending.newEmail

    // Rely on the `users.email` unique constraint to atomically detect
    // a race with another signup/change claiming the same address.
    try {
      await user.save()
    } catch (error: unknown) {
      await pending.delete()
      if (isUniqueConstraintViolation(error)) {
        throw new errors.E_HTTP_EXCEPTION('That email is already in use', { status: 409 })
      }
      throw error
    }

    await pending.delete()

    return serialize(UserTransformer.transform(user))
  }
}

function isUniqueConstraintViolation(error: unknown): boolean {
  const parsed = dbErrorSchema.safeParse(error)
  if (!parsed.success) return false
  const { code } = parsed.data
  // MySQL: ER_DUP_ENTRY; Postgres: unique_violation; SQLite: SQLITE_CONSTRAINT*
  return code === 'ER_DUP_ENTRY' || code === '23505' || code.startsWith('SQLITE_CONSTRAINT')
}
