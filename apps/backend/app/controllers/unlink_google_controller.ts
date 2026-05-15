import UserTransformer from '#transformers/user_transformer'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'

export default class UnlinkGoogleController {
  async destroy({ auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()

    if (!user.googleId) {
      throw new errors.E_HTTP_EXCEPTION('Account is not linked to Google', { status: 422 })
    }

    if (!user.password || user.password.length === 0) {
      throw new errors.E_HTTP_EXCEPTION(
        'Set a password before unlinking Google — otherwise you would be locked out.',
        { status: 422 }
      )
    }

    user.googleId = null
    await user.save()

    return serialize(UserTransformer.transform(user))
  }
}
