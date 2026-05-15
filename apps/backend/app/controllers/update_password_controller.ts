import User from '#models/user'
import UserTransformer from '#transformers/user_transformer'
import { updatePasswordValidator } from '#validators/user'
import hash from '@adonisjs/core/services/hash'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'

export default class UpdatePasswordController {
  async update({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const data = await request.validateUsing(updatePasswordValidator)

    const existingPassword = user.password

    if (existingPassword && existingPassword.length > 0) {
      if (!data.currentPassword) {
        throw new errors.E_HTTP_EXCEPTION('Current password is required', { status: 422 })
      }

      const isValid = await hash.verify(existingPassword, data.currentPassword)
      if (!isValid) {
        throw new errors.E_HTTP_EXCEPTION('Current password is incorrect', { status: 422 })
      }
    }

    user.password = data.newPassword
    await user.save()

    // Sign out every other device. The current token stays so the user
    // doesn't have to re-authenticate the session that just made the change.
    // The auth middleware always attaches currentAccessToken on protected
    // routes — if it's missing we have no safe identifier to spare and would
    // accidentally revoke every session including this one. Fail loudly.
    const currentTokenId = user.currentAccessToken?.identifier
    if (currentTokenId === undefined) {
      throw new errors.E_HTTP_EXCEPTION('Current session not available', { status: 500 })
    }
    const tokens = await User.accessTokens.all(user)
    await Promise.all(
      tokens
        .filter((token) => token.identifier !== currentTokenId)
        .map((token) => User.accessTokens.delete(user, token.identifier))
    )

    return serialize(UserTransformer.transform(user))
  }
}
