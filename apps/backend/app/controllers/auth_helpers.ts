import User from '#models/user'
import UserTransformer from '#transformers/user_transformer'
import type { AccessToken } from '@adonisjs/auth/access_tokens'
import crypto from 'node:crypto'

export function buildAuthResponse(user: User, token: AccessToken) {
  if (!token.value) throw new Error('Token creation failed')

  return {
    user: UserTransformer.transform(user),
    token: token.value.release(),
  }
}

/**
 * Generate a random single-use token with its sha256 digest.
 * The raw value is sent to the user (email link); only the digest is stored.
 */
export function generateSingleUseToken(): { raw: string; tokenHash: string } {
  const raw = crypto.randomBytes(32).toString('base64url')
  const tokenHash = hashSingleUseToken(raw)
  return { raw, tokenHash }
}

export function hashSingleUseToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex')
}

/**
 * Revoke every access token belonging to a user. Used when credentials
 * change (password reset, password update) so existing sessions can't
 * continue with a now-stale proof of identity.
 */
export async function revokeAllAccessTokens(user: User): Promise<void> {
  const tokens = await User.accessTokens.all(user)
  await Promise.all(tokens.map((token) => User.accessTokens.delete(user, token.identifier)))
}
