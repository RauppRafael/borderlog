import User from '#models/user'
import PasswordResetToken from '#models/password_reset_token'
import PasswordResetNotification from '#mails/password_reset_notification'
import { forgotPasswordValidator, resetPasswordValidator } from '#validators/user'
import {
  generateSingleUseToken,
  hashSingleUseToken,
  revokeAllAccessTokens,
} from '#controllers/auth_helpers'
import mail from '@adonisjs/mail/services/main'
import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'
import { DateTime } from 'luxon'

const TOKEN_TTL_MINUTES = 60

export default class ForgotPasswordController {
  /**
   * Request a password reset email. Always responds success to avoid
   * leaking which emails have accounts.
   */
  async store({ request, serialize }: HttpContext) {
    const { email } = await request.validateUsing(forgotPasswordValidator)

    const user = await User.findBy('email', email)

    if (user) {
      // Invalidate any pending tokens for this user
      await PasswordResetToken.query().where('userId', user.id).delete()

      const { raw, tokenHash } = generateSingleUseToken()

      await PasswordResetToken.create({
        userId: user.id,
        tokenHash,
        expiresAt: DateTime.now().plus({ minutes: TOKEN_TTL_MINUTES }),
      })

      const resetUrl = `${env.get('FRONTEND_URL')}/auth/reset-password?token=${encodeURIComponent(raw)}`

      await mail.send(
        new PasswordResetNotification({ email: user.email, fullName: user.fullName }, resetUrl)
      )
    }

    return serialize({
      message: 'If an account exists for that email, a password reset link has been sent.',
    })
  }

  /**
   * Complete a password reset using the emailed token.
   */
  async update({ request, serialize }: HttpContext) {
    const { token, password } = await request.validateUsing(resetPasswordValidator)

    const record = await PasswordResetToken.findBy('tokenHash', hashSingleUseToken(token))

    if (!record) {
      throw new errors.E_HTTP_EXCEPTION('Invalid or expired reset link', { status: 422 })
    }

    if (record.expiresAt < DateTime.now()) {
      await record.delete()
      throw new errors.E_HTTP_EXCEPTION('Invalid or expired reset link', { status: 422 })
    }

    const user = await User.findOrFail(record.userId)
    user.password = password
    await user.save()

    // Invalidate all reset tokens and active sessions so a stolen
    // session cannot survive an account-recovery flow.
    await PasswordResetToken.query().where('userId', user.id).delete()
    await revokeAllAccessTokens(user)

    return serialize({
      message: 'Password has been reset. You can now sign in.',
    })
  }
}
