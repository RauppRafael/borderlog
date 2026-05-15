import { test } from '@japa/runner'
import User from '#models/user'
import PasswordResetToken from '#models/password_reset_token'
import testUtils from '@adonisjs/core/services/test_utils'
import mail from '@adonisjs/mail/services/main'
import { DateTime } from 'luxon'
import crypto from 'node:crypto'

/**
 * Manually mint a reset token pair matching the hash format used by
 * the controller. Keeps these tests independent of the mail transport.
 */
async function mintToken(userId: number, options: { expired?: boolean } = {}) {
  const raw = crypto.randomBytes(32).toString('base64url')
  const tokenHash = crypto.createHash('sha256').update(raw).digest('hex')
  const expiresAt = options.expired
    ? DateTime.now().minus({ minutes: 5 })
    : DateTime.now().plus({ minutes: 60 })

  await PasswordResetToken.create({ userId, tokenHash, expiresAt })
  return raw
}

test.group('Auth — forgot password request', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => {
    mail.fake()
    return () => mail.restore()
  })

  test('POST /auth/forgot-password creates a token for an existing user', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Forgotful',
      email: 'forget@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/auth/forgot-password').json({
      email: 'forget@example.com',
    })

    response.assertStatus(200)

    const token = await PasswordResetToken.findBy('userId', user.id)
    assert.isNotNull(token)
  })

  test('POST /auth/forgot-password returns 200 even for unknown emails', async ({
    client,
    assert,
  }) => {
    const response = await client.post('/v1/auth/forgot-password').json({
      email: 'ghost@example.com',
    })

    response.assertStatus(200)

    const count = await PasswordResetToken.query().count('* as total')
    assert.equal(Number(count[0]?.$extras.total), 0)
  })

  test('POST /auth/forgot-password invalidates prior tokens for the same user', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'User',
      email: 'reuse@example.com',
      password: 'password123',
    })

    await client.post('/v1/auth/forgot-password').json({ email: 'reuse@example.com' })
    await client.post('/v1/auth/forgot-password').json({ email: 'reuse@example.com' })

    const count = await PasswordResetToken.query().where('userId', user.id).count('* as total')
    assert.equal(Number(count[0]?.$extras.total), 1)
  })

  test('POST /auth/forgot-password rejects invalid email format', async ({ client }) => {
    const response = await client.post('/v1/auth/forgot-password').json({
      email: 'not-an-email',
    })
    response.assertStatus(422)
  })
})

test.group('Auth — reset password', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('POST /auth/reset-password rotates the password with a valid token', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Reset',
      email: 'reset@example.com',
      password: 'oldpassword',
    })

    const token = await mintToken(user.id)

    const response = await client.post('/v1/auth/reset-password').json({
      token,
      password: 'newpassword123',
      passwordConfirmation: 'newpassword123',
    })

    response.assertStatus(200)

    const badLogin = await client.post('/v1/auth/login').json({
      email: 'reset@example.com',
      password: 'oldpassword',
    })
    badLogin.assertStatus(400)

    const goodLogin = await client.post('/v1/auth/login').json({
      email: 'reset@example.com',
      password: 'newpassword123',
    })
    goodLogin.assertStatus(200)

    // Token consumed
    const leftover = await PasswordResetToken.findBy('userId', user.id)
    assert.isNull(leftover)
  })

  test('POST /auth/reset-password rejects an invalid token', async ({ client }) => {
    const response = await client.post('/v1/auth/reset-password').json({
      token: 'nope',
      password: 'newpassword123',
      passwordConfirmation: 'newpassword123',
    })
    response.assertStatus(422)
  })

  test('POST /auth/reset-password rejects an expired token', async ({ client }) => {
    const user = await User.create({
      fullName: 'Expired',
      email: 'expired@example.com',
      password: 'password123',
    })

    const token = await mintToken(user.id, { expired: true })

    const response = await client.post('/v1/auth/reset-password').json({
      token,
      password: 'newpassword123',
      passwordConfirmation: 'newpassword123',
    })
    response.assertStatus(422)
  })

  test('POST /auth/reset-password rejects a confirmation mismatch', async ({ client }) => {
    const response = await client.post('/v1/auth/reset-password').json({
      token: 'whatever',
      password: 'newpassword1',
      passwordConfirmation: 'newpassword2',
    })

    response.assertStatus(422)
  })

  test('POST /auth/reset-password revokes every existing access token', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Revoked',
      email: 'revoke-on-reset@example.com',
      password: 'oldpassword',
    })

    // Stand up a few live sessions for this user.
    await User.accessTokens.create(user)
    await User.accessTokens.create(user)
    await User.accessTokens.create(user)

    const tokensBefore = await User.accessTokens.all(user)
    assert.equal(tokensBefore.length, 3)

    const token = await mintToken(user.id)

    const response = await client.post('/v1/auth/reset-password').json({
      token,
      password: 'newpassword123',
      passwordConfirmation: 'newpassword123',
    })

    response.assertStatus(200)

    const tokensAfter = await User.accessTokens.all(user)
    assert.equal(tokensAfter.length, 0)
  })
})
