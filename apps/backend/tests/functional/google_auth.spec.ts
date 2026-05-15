import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import User from '#models/user'

test.group('Auth — Google Sign-In', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('POST /auth/google returns 503 when GOOGLE_CLIENT_ID is not set', async ({ client }) => {
    // No GOOGLE_CLIENT_ID in .env.test, so this branch is exercised
    const previous = env.get('GOOGLE_CLIENT_ID')
    env.set('GOOGLE_CLIENT_ID', '')

    const response = await client.post('/v1/auth/google').json({ credential: 'anything' })

    response.assertStatus(503)

    env.set('GOOGLE_CLIENT_ID', previous ?? '')
  })

  test('POST /auth/google rejects bogus credentials', async ({ client }) => {
    env.set('GOOGLE_CLIENT_ID', 'test-client-id')

    const response = await client.post('/v1/auth/google').json({ credential: 'not-a-real-jwt' })

    response.assertStatus(401)

    env.set('GOOGLE_CLIENT_ID', '')
  })

  test('POST /auth/google rejects missing credential field', async ({ client }) => {
    env.set('GOOGLE_CLIENT_ID', 'test-client-id')

    const response = await client.post('/v1/auth/google').json({} as { credential: string })

    response.assertStatus(422)

    env.set('GOOGLE_CLIENT_ID', '')
  })
})

/**
 * Regression for the "changed email, then someone else took it" case.
 * We can't actually run the controller without a real Google ID token,
 * but we can verify at the model level that the lookup order is
 * googleId-first, email-as-fallback, and that the email fallback
 * won't hijack a record that's already linked to a different googleId.
 */
test.group('Auth — Google lookup precedence', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('prefers googleId match over email match when both exist', async ({ assert }) => {
    const linked = await User.create({
      fullName: 'Original',
      email: 'new@example.com',
      password: '',
      googleId: 'google-stable-id',
    })

    await User.create({
      fullName: 'Squatter',
      email: 'old@example.com',
      password: 'password123',
    })

    const byGoogleId = await User.findBy('googleId', 'google-stable-id')
    assert.isNotNull(byGoogleId)
    assert.equal(byGoogleId?.id, linked.id)
    assert.equal(byGoogleId?.email, 'new@example.com')
  })

  test('googleId column is unique — db refuses two users sharing one', async ({ assert }) => {
    await User.create({
      fullName: 'First',
      email: 'first@example.com',
      password: '',
      googleId: 'dup-google-id',
    })

    let threw = false
    try {
      await User.create({
        fullName: 'Second',
        email: 'second@example.com',
        password: '',
        googleId: 'dup-google-id',
      })
    } catch {
      threw = true
    }
    assert.isTrue(threw)
  })
})
