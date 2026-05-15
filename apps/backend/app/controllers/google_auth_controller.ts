import User from '#models/user'
import { googleAuthValidator } from '#validators/user'
import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'
import { OAuth2Client } from 'google-auth-library'
import { buildAuthResponse } from './auth_helpers.js'

let cachedClient: OAuth2Client | null = null

function getClient(): OAuth2Client {
  if (!cachedClient) {
    cachedClient = new OAuth2Client()
  }
  return cachedClient
}

export default class GoogleAuthController {
  /**
   * Handle Google Sign-In. Receives the ID token (credential) from
   * Google Identity Services on the front-end and verifies it against
   * Google's published JWKS before creating or updating the account.
   */
  async store({ request, serialize }: HttpContext) {
    const clientId = env.get('GOOGLE_CLIENT_ID')
    if (!clientId) {
      throw new errors.E_HTTP_EXCEPTION('Google Sign-In is not configured', { status: 503 })
    }

    const { credential } = await request.validateUsing(googleAuthValidator)

    let payload
    try {
      const ticket = await getClient().verifyIdToken({
        idToken: credential,
        audience: clientId,
      })
      payload = ticket.getPayload()
    } catch {
      throw new errors.E_HTTP_EXCEPTION('Invalid Google credential', { status: 401 })
    }

    if (!payload || !payload.sub || !payload.email) {
      throw new errors.E_HTTP_EXCEPTION('Google credential missing required fields', {
        status: 401,
      })
    }

    if (payload.email_verified === false) {
      throw new errors.E_HTTP_EXCEPTION('Google email is not verified', { status: 401 })
    }

    const googleId = payload.sub
    const email = payload.email
    const fullName = payload.name ?? null
    const avatarUrl = payload.picture ?? null

    // Prefer matching by googleId — it's Google's immutable `sub` claim
    // and survives the user changing their own email in either system.
    // Only fall back to email for the initial link from an existing
    // email-signup account.
    let user = await User.findBy('googleId', googleId)

    if (!user) {
      const emailUser = await User.findBy('email', email)
      if (emailUser) {
        if (emailUser.googleId && emailUser.googleId !== googleId) {
          // A different Google account already owns this email record —
          // refuse rather than silently hijack it.
          throw new errors.E_HTTP_EXCEPTION('This email is linked to a different Google account', {
            status: 409,
          })
        }
        emailUser.googleId = googleId
        if (!emailUser.avatarUrl && avatarUrl) emailUser.avatarUrl = avatarUrl
        await emailUser.save()
        user = emailUser
      }
    } else if (!user.avatarUrl && avatarUrl) {
      user.avatarUrl = avatarUrl
      await user.save()
    }

    if (!user) {
      user = await User.create({
        email,
        fullName,
        googleId,
        avatarUrl,
        password: '',
      })
    }

    const token = await User.accessTokens.create(user)

    return serialize(buildAuthResponse(user, token))
  }
}
