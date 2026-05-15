import type { AccessToken } from '@adonisjs/auth/access_tokens'
import { BaseTransformer } from '@adonisjs/core/transformers'

export interface SessionResource {
  token: AccessToken
  isCurrent: boolean
}

export default class SessionTransformer extends BaseTransformer<SessionResource> {
  toObject() {
    const { token, isCurrent } = this.resource
    return {
      id: String(token.identifier),
      name: token.name ?? null,
      createdAt: token.createdAt?.toISOString() ?? null,
      lastUsedAt: token.lastUsedAt?.toISOString() ?? null,
      expiresAt: token.expiresAt?.toISOString() ?? null,
      current: isCurrent,
    }
  }
}
