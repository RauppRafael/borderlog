import UserTransformer from '#transformers/user_transformer'
import drive from '@adonisjs/drive/services/main'
import sharp from 'sharp'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'
import crypto from 'node:crypto'

const MAX_AVATAR_BYTES = 5 * 1024 * 1024
const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp']
const OUTPUT_SIZE = 256

export default class AvatarController {
  async store({ auth, request, logger, serialize }: HttpContext) {
    const user = auth.getUserOrFail()

    const file = request.file('avatar', {
      size: MAX_AVATAR_BYTES,
      extnames: ACCEPTED_EXTENSIONS,
    })

    if (!file) {
      throw new errors.E_HTTP_EXCEPTION('No file uploaded under field "avatar"', { status: 422 })
    }

    if (!file.isValid) {
      const message = file.errors[0]?.message ?? 'Invalid file'
      throw new errors.E_HTTP_EXCEPTION(message, { status: 422 })
    }

    if (!file.tmpPath) {
      throw new errors.E_HTTP_EXCEPTION('Uploaded file has no accessible path', { status: 500 })
    }

    const resized = await sharp(file.tmpPath)
      .rotate()
      .resize(OUTPUT_SIZE, OUTPUT_SIZE, { fit: 'cover', position: 'center' })
      .webp({ quality: 85 })
      .toBuffer()

    const disk = drive.use()
    const previousKey = user.avatarKey
    const newKey = `avatars/${user.id}/${crypto.randomUUID()}.webp`

    await disk.put(newKey, resized, {
      contentType: 'image/webp',
      visibility: 'public',
    })

    user.avatarKey = newKey
    user.avatarUrl = null
    await user.save()

    if (previousKey) {
      await disk.delete(previousKey).catch((error: unknown) => {
        logger.error({ err: error, key: previousKey }, 'Failed to delete previous avatar')
      })
    }

    return serialize(UserTransformer.transform(user))
  }

  async destroy({ auth, logger, serialize }: HttpContext) {
    const user = auth.getUserOrFail()

    const previousKey = user.avatarKey
    user.avatarKey = null
    user.avatarUrl = null
    await user.save()

    if (previousKey) {
      await drive
        .use()
        .delete(previousKey)
        .catch((error: unknown) => {
          logger.error({ err: error, key: previousKey }, 'Failed to delete avatar')
        })
    }

    return serialize(UserTransformer.transform(user))
  }
}
