import { deleteAccountValidator } from '#validators/user'
import drive from '@adonisjs/drive/services/main'
import hash from '@adonisjs/core/services/hash'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'

export default class DeleteAccountController {
  async destroy({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const data = await request.validateUsing(deleteAccountValidator)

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

    const avatarKey = user.avatarKey

    // Cascading FKs handle location_entries, auth_access_tokens,
    // password_reset_tokens, and pending_email_changes.
    await user.delete()

    if (avatarKey) {
      await drive
        .use()
        .delete(avatarKey)
        .catch(() => undefined)
    }

    return serialize({
      message: 'Account deleted',
    })
  }
}
