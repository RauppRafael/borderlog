import type User from '#models/user'
import { BaseTransformer } from '@adonisjs/core/transformers'
import drive from '@adonisjs/drive/services/main'

export default class UserTransformer extends BaseTransformer<User> {
  async toObject() {
    return {
      id: this.resource.id,
      fullName: this.resource.fullName,
      email: this.resource.email,
      avatarUrl: await this.resolveAvatarUrl(),
      createdAt: this.resource.createdAt.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
      updatedAt: this.resource.updatedAt?.toFormat("yyyy-MM-dd'T'HH:mm:ss") ?? null,
      initials: this.resource.initials,
      hasPassword: !!this.resource.password && this.resource.password.length > 0,
      hasGoogle: !!this.resource.googleId,
    }
  }

  private async resolveAvatarUrl(): Promise<string | null> {
    if (this.resource.avatarKey) {
      return drive.use().getSignedUrl(this.resource.avatarKey, { expiresIn: '7 days' })
    }
    return this.resource.avatarUrl
  }
}
