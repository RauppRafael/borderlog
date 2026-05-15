import User from '#models/user'
import SessionTransformer from '#transformers/session_transformer'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'

export default class SessionsController {
  /**
   * List every access token (session) the user currently has.
   */
  async index({ auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const currentId = user.currentAccessToken?.identifier

    const tokens = await User.accessTokens.all(user)
    const resources = tokens.map((token) => ({
      token,
      isCurrent: currentId !== undefined && token.identifier === currentId,
    }))

    return serialize({
      sessions: SessionTransformer.transform(resources),
    })
  }

  /**
   * Revoke a specific session by its token id.
   */
  async destroy({ auth, params, serialize }: HttpContext) {
    const user = auth.getUserOrFail()

    const targetId = String(params.id)
    const tokens = await User.accessTokens.all(user)
    const token = tokens.find((t) => String(t.identifier) === targetId)

    if (!token) {
      throw new errors.E_HTTP_EXCEPTION('Session not found', { status: 404 })
    }

    await User.accessTokens.delete(user, token.identifier)

    return serialize({
      message: 'Session revoked',
    })
  }
}
