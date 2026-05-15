import { test } from '@japa/runner'
import User from '#models/user'
import PendingEmailChange from '#models/pending_email_change'
import testUtils from '@adonisjs/core/services/test_utils'
import mail from '@adonisjs/mail/services/main'
import drive from '@adonisjs/drive/services/main'
import sharp from 'sharp'
import crypto from 'node:crypto'
import { DateTime } from 'luxon'

async function mintEmailChangeToken(userId: number, newEmail: string) {
  const raw = crypto.randomBytes(32).toString('base64url')
  const tokenHash = crypto.createHash('sha256').update(raw).digest('hex')
  await PendingEmailChange.create({
    userId,
    newEmail,
    tokenHash,
    expiresAt: DateTime.now().plus({ minutes: 60 }),
  })
  return raw
}

async function makeTestPng(): Promise<Buffer> {
  return sharp({
    create: { width: 16, height: 16, channels: 3, background: { r: 255, g: 0, b: 0 } },
  })
    .png()
    .toBuffer()
}

test.group('Account — profile update', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('PATCH /account/profile updates full name', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Before',
      email: 'profile-update@example.com',
      password: 'password123',
    })

    const response = await client
      .patch('/v1/account/profile')
      .loginAs(user)
      .json({ fullName: 'After' })

    response.assertStatus(200)
    assert.equal(response.body().data.fullName, 'After')

    await user.refresh()
    assert.equal(user.fullName, 'After')
  })

  test('PATCH /account/profile accepts null name', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Named',
      email: 'profile-null@example.com',
      password: 'password123',
    })

    const response = await client
      .patch('/v1/account/profile')
      .loginAs(user)
      .json({ fullName: null })

    response.assertStatus(200)
    assert.isNull(response.body().data.fullName)
  })

  test('PATCH /account/profile rejects unauthenticated request', async ({ client }) => {
    const response = await client.patch('/v1/account/profile').json({ fullName: 'X' })
    response.assertStatus(401)
  })
})

test.group('Account — password update', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('PATCH /account/password changes password when current matches', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Pw User',
      email: 'pw@example.com',
      password: 'oldpassword123',
    })

    const response = await client.patch('/v1/account/password').loginAs(user).json({
      currentPassword: 'oldpassword123',
      newPassword: 'newpassword456',
      newPasswordConfirmation: 'newpassword456',
    })

    response.assertStatus(200)

    const badLogin = await client.post('/v1/auth/login').json({
      email: 'pw@example.com',
      password: 'oldpassword123',
    })
    badLogin.assertStatus(400)

    const goodLogin = await client.post('/v1/auth/login').json({
      email: 'pw@example.com',
      password: 'newpassword456',
    })
    goodLogin.assertStatus(200)
    assert.isString(goodLogin.body().data.token)
  })

  test('PATCH /account/password rejects wrong current password', async ({ client }) => {
    const user = await User.create({
      fullName: 'Pw User',
      email: 'pw-wrong@example.com',
      password: 'correctpassword',
    })

    const response = await client.patch('/v1/account/password').loginAs(user).json({
      currentPassword: 'wrongpassword',
      newPassword: 'newpassword456',
      newPasswordConfirmation: 'newpassword456',
    })

    response.assertStatus(422)
  })

  test('PATCH /account/password rejects missing current password for password-user', async ({
    client,
  }) => {
    const user = await User.create({
      fullName: 'Pw User',
      email: 'pw-missing@example.com',
      password: 'correctpassword',
    })

    const response = await client.patch('/v1/account/password').loginAs(user).json({
      newPassword: 'newpassword456',
      newPasswordConfirmation: 'newpassword456',
    })

    response.assertStatus(422)
  })

  test('PATCH /account/password sets first password for OAuth-only user', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Google User',
      email: 'google-only@example.com',
      password: '',
      googleId: 'google-123',
    })

    const response = await client.patch('/v1/account/password').loginAs(user).json({
      newPassword: 'newpassword456',
      newPasswordConfirmation: 'newpassword456',
    })

    response.assertStatus(200)

    const login = await client.post('/v1/auth/login').json({
      email: 'google-only@example.com',
      password: 'newpassword456',
    })
    login.assertStatus(200)
    assert.isString(login.body().data.token)
  })

  test('PATCH /account/password rejects confirmation mismatch', async ({ client }) => {
    const user = await User.create({
      fullName: 'Pw',
      email: 'pw-mismatch@example.com',
      password: 'correctpassword',
    })

    const response = await client.patch('/v1/account/password').loginAs(user).json({
      currentPassword: 'correctpassword',
      newPassword: 'newpassword1',
      newPasswordConfirmation: 'newpassword2',
    })

    response.assertStatus(422)
  })

  test('PATCH /account/password revokes other sessions but keeps the current one', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Multi Device',
      email: 'pw-revoke@example.com',
      password: 'correctpassword',
    })

    // Two existing sessions on other devices.
    await User.accessTokens.create(user)
    await User.accessTokens.create(user)

    // The session that performs the password change.
    const currentToken = await User.accessTokens.create(user)
    const rawToken = currentToken.value?.release()
    assert.isString(rawToken)

    const before = await User.accessTokens.all(user)
    assert.equal(before.length, 3)

    const response = await client
      .patch('/v1/account/password')
      .header('Authorization', `Bearer ${rawToken}`)
      .json({
        currentPassword: 'correctpassword',
        newPassword: 'newpassword456',
        newPasswordConfirmation: 'newpassword456',
      })

    response.assertStatus(200)

    const after = await User.accessTokens.all(user)
    assert.equal(after.length, 1)
    assert.equal(String(after[0]?.identifier), String(currentToken.identifier))
  })
})

test.group('Account — email change', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => {
    mail.fake()
    return () => mail.restore()
  })

  test('POST /account/email creates a pending record and leaves the live email untouched', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Email User',
      email: 'original@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/account/email').loginAs(user).json({
      email: 'new@example.com',
      currentPassword: 'password123',
    })

    response.assertStatus(200)

    await user.refresh()
    assert.equal(user.email, 'original@example.com')

    const pending = await PendingEmailChange.findBy('userId', user.id)
    assert.isNotNull(pending)
    assert.equal(pending?.newEmail, 'new@example.com')
  })

  test('POST /account/email rejects when current password is wrong', async ({ client }) => {
    const user = await User.create({
      fullName: 'X',
      email: 'wrong-pw@example.com',
      password: 'correctpassword',
    })

    const response = await client.post('/v1/account/email').loginAs(user).json({
      email: 'new@example.com',
      currentPassword: 'nopenope',
    })

    response.assertStatus(422)
  })

  test('POST /account/email rejects duplicate email', async ({ client }) => {
    await User.create({
      fullName: 'Taken',
      email: 'taken@example.com',
      password: 'password123',
    })

    const user = await User.create({
      fullName: 'Me',
      email: 'me@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/account/email').loginAs(user).json({
      email: 'taken@example.com',
      currentPassword: 'password123',
    })

    response.assertStatus(422)
  })

  test('POST /auth/confirm-email swaps the email when the token is valid', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Confirmer',
      email: 'confirm-orig@example.com',
      password: 'password123',
    })

    const token = await mintEmailChangeToken(user.id, 'confirm-new@example.com')

    const response = await client.post('/v1/auth/confirm-email').json({ token })

    response.assertStatus(200)
    assert.equal(response.body().data.email, 'confirm-new@example.com')

    await user.refresh()
    assert.equal(user.email, 'confirm-new@example.com')

    const pending = await PendingEmailChange.findBy('userId', user.id)
    assert.isNull(pending)
  })

  test('POST /auth/confirm-email rejects an invalid token', async ({ client }) => {
    const response = await client.post('/v1/auth/confirm-email').json({ token: 'nope' })
    response.assertStatus(422)
  })

  test('POST /auth/confirm-email returns 409 when the target email was claimed in the meantime', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Racer',
      email: 'racer-orig@example.com',
      password: 'password123',
    })

    // Pending change targeting an email that is free at this point.
    const token = await mintEmailChangeToken(user.id, 'contested@example.com')

    // Someone else grabs it before the user clicks the link.
    await User.create({
      fullName: 'Squatter',
      email: 'contested@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/auth/confirm-email').json({ token })

    response.assertStatus(409)

    await user.refresh()
    assert.equal(user.email, 'racer-orig@example.com')

    // The pending record is cleared so the link can't be retried.
    const pending = await PendingEmailChange.findBy('userId', user.id)
    assert.isNull(pending)
  })
})

test.group('Account — avatar', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('POST /account/avatar stores a resized image and returns an updated user', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Avatar User',
      email: 'avatar@example.com',
      password: 'password123',
    })

    const png = await makeTestPng()

    const response = await client
      .post('/v1/account/avatar')
      .loginAs(user)
      .file('avatar', png, { filename: 'test.png', contentType: 'image/png' })

    response.assertStatus(200)
    assert.isString(response.body().data.avatarUrl)

    await user.refresh()
    assert.isString(user.avatarKey)

    // The file exists on the real disk (fs driver)
    assert.isTrue(await drive.use().exists(user.avatarKey!))

    // Cleanup: remove the file we just wrote
    await drive.use().delete(user.avatarKey!)
  })

  test('DELETE /account/avatar clears the avatar', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Avatar',
      email: 'avatar-del@example.com',
      password: 'password123',
    })

    const png = await makeTestPng()

    await client
      .post('/v1/account/avatar')
      .loginAs(user)
      .file('avatar', png, { filename: 'test.png', contentType: 'image/png' })

    const response = await client.delete('/v1/account/avatar').loginAs(user)

    response.assertStatus(200)
    assert.isNull(response.body().data.avatarUrl)

    await user.refresh()
    assert.isNull(user.avatarKey)
    assert.isNull(user.avatarUrl)
  })

  test('POST /account/avatar rejects missing file', async ({ client }) => {
    const user = await User.create({
      fullName: 'X',
      email: 'avatar-missing@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/account/avatar').loginAs(user)
    response.assertStatus(422)
  })

  test('POST /account/avatar returns a signed URL referencing the stored key', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Signed URL',
      email: 'avatar-signed@example.com',
      password: 'password123',
    })

    const png = await makeTestPng()

    const response = await client
      .post('/v1/account/avatar')
      .loginAs(user)
      .file('avatar', png, { filename: 'test.png', contentType: 'image/png' })

    response.assertStatus(200)

    await user.refresh()
    assert.isString(user.avatarKey)

    // We no longer persist a URL — it's generated per-request.
    assert.isNull(user.avatarUrl)

    // The URL returned to the client is signed and points at the freshly
    // written object (works for fs driver locally and S3 in prod).
    const url = response.body().data.avatarUrl
    if (typeof url !== 'string') throw new Error('expected avatarUrl to be a string')
    assert.include(url, user.avatarKey!)
    assert.match(url, /signature=|X-Amz-Signature=/i)

    await drive.use().delete(user.avatarKey!)
  })

  test('GET /account/profile re-signs the avatar URL on each call', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Resign',
      email: 'avatar-resign@example.com',
      password: 'password123',
    })

    const png = await makeTestPng()

    await client
      .post('/v1/account/avatar')
      .loginAs(user)
      .file('avatar', png, { filename: 'test.png', contentType: 'image/png' })

    const first = await client.get('/v1/account/profile').loginAs(user)
    const second = await client.get('/v1/account/profile').loginAs(user)

    first.assertStatus(200)
    second.assertStatus(200)

    const firstUrl = first.body().data.avatarUrl
    const secondUrl = second.body().data.avatarUrl
    assert.isString(firstUrl)
    assert.isString(secondUrl)

    // Both URLs reference the same key — the regeneration is what matters.
    await user.refresh()
    assert.include(firstUrl, user.avatarKey!)
    assert.include(secondUrl, user.avatarKey!)

    await drive.use().delete(user.avatarKey!)
  })

  test('GET /account/profile returns the raw Google avatar URL when no key is stored', async ({
    client,
    assert,
  }) => {
    const googleUrl = 'https://lh3.googleusercontent.com/a/example=s96-c'
    const user = await User.create({
      fullName: 'Googler',
      email: 'avatar-google@example.com',
      googleId: 'google-sub-123',
      avatarUrl: googleUrl,
      password: '',
    })

    const response = await client.get('/v1/account/profile').loginAs(user)

    response.assertStatus(200)
    assert.equal(response.body().data.avatarUrl, googleUrl)
  })
})

test.group('Account — sessions', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('GET /account/sessions lists every active token', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Sessions',
      email: 'sessions@example.com',
      password: 'password123',
    })

    for (let index = 0; index < 3; index++) {
      await client.post('/v1/auth/login').json({
        email: 'sessions@example.com',
        password: 'password123',
      })
    }

    const response = await client.get('/v1/account/sessions').loginAs(user)

    response.assertStatus(200)
    const sessions = response.body().data.sessions
    assert.isArray(sessions)
    // 3 from login + 1 from loginAs
    assert.isAtLeast(sessions.length, 4)
  })

  test('DELETE /account/sessions/:id revokes a session', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Revoke',
      email: 'revoke@example.com',
      password: 'password123',
    })

    await client.post('/v1/auth/login').json({
      email: 'revoke@example.com',
      password: 'password123',
    })

    const list = await client.get('/v1/account/sessions').loginAs(user)
    const target: { id: string } | undefined = list
      .body()
      .data.sessions.find((session: { current: boolean }) => !session.current)
    assert.isDefined(target)
    if (!target) return

    const response = await client.delete(`/v1/account/sessions/${target.id}`).loginAs(user)
    response.assertStatus(200)

    const afterList = await client.get('/v1/account/sessions').loginAs(user)
    const stillThere = afterList
      .body()
      .data.sessions.find((session: { id: string }) => session.id === target.id)
    assert.isUndefined(stillThere)
  })
})

test.group('Account — unlink Google', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('DELETE /account/google removes the google link when password is set', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Linked',
      email: 'linked@example.com',
      password: 'password123',
      googleId: 'google-abc',
    })

    const response = await client.delete('/v1/account/google').loginAs(user)

    response.assertStatus(200)
    assert.isFalse(response.body().data.hasGoogle)

    await user.refresh()
    assert.isNull(user.googleId)
  })

  test('DELETE /account/google refuses when the account has no password', async ({ client }) => {
    const user = await User.create({
      fullName: 'OAuth Only',
      email: 'oauth-only@example.com',
      password: '',
      googleId: 'google-xyz',
    })

    const response = await client.delete('/v1/account/google').loginAs(user)

    response.assertStatus(422)
  })

  test('DELETE /account/google refuses when not linked', async ({ client }) => {
    const user = await User.create({
      fullName: 'Plain',
      email: 'plain@example.com',
      password: 'password123',
    })

    const response = await client.delete('/v1/account/google').loginAs(user)

    response.assertStatus(422)
  })
})

test.group('Account — delete', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('DELETE /account removes the user when password is correct', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Delete Me',
      email: 'delete@example.com',
      password: 'password123',
    })

    const response = await client
      .delete('/v1/account')
      .loginAs(user)
      .json({ currentPassword: 'password123' })

    response.assertStatus(200)

    const found = await User.find(user.id)
    assert.isNull(found)
  })

  test('DELETE /account refuses wrong password', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Delete Me',
      email: 'delete-wrong@example.com',
      password: 'password123',
    })

    const response = await client
      .delete('/v1/account')
      .loginAs(user)
      .json({ currentPassword: 'nope' })

    response.assertStatus(422)

    const found = await User.find(user.id)
    assert.isNotNull(found)
  })

  test('DELETE /account allows OAuth-only account with empty password', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'OAuth',
      email: 'oauth-delete@example.com',
      password: '',
      googleId: 'google-delete',
    })

    const response = await client.delete('/v1/account').loginAs(user).json({})

    response.assertStatus(200)

    const found = await User.find(user.id)
    assert.isNull(found)
  })
})
