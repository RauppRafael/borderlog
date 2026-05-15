import { test } from '@japa/runner'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'

test.group('Auth — signup, login, profile, logout', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('signup creates a user and returns token', async ({ client, assert }) => {
    const response = await client.post('/v1/auth/signup').json({
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      password: 'password123',
      passwordConfirmation: 'password123',
    })

    response.assertStatus(200)

    const body = response.body().data
    assert.properties(body, ['user', 'token'])
    assert.equal(body.user.email, 'jane@example.com')
    assert.equal(body.user.fullName, 'Jane Doe')
    assert.equal(body.user.initials, 'JD')
    assert.isString(body.token)
    assert.isNumber(body.user.id)
    assert.isString(body.user.createdAt)
  })

  test('signup rejects duplicate email', async ({ client }) => {
    await User.create({
      fullName: 'Existing User',
      email: 'taken@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/auth/signup').json({
      fullName: 'Another User',
      email: 'taken@example.com',
      password: 'password123',
      passwordConfirmation: 'password123',
    })

    response.assertStatus(422)
  })

  test('signup rejects weak password', async ({ client }) => {
    const response = await client.post('/v1/auth/signup').json({
      fullName: 'Short Pass',
      email: 'short@example.com',
      password: '123',
      passwordConfirmation: '123',
    })

    response.assertStatus(422)
  })

  test('signup rejects fullName longer than 120 characters', async ({ client }) => {
    const response = await client.post('/v1/auth/signup').json({
      fullName: 'a'.repeat(121),
      email: 'too-long@example.com',
      password: 'password123',
      passwordConfirmation: 'password123',
    })

    response.assertStatus(422)
  })

  test('login returns user and token', async ({ client, assert }) => {
    await User.create({
      fullName: 'Login User',
      email: 'login@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/auth/login').json({
      email: 'login@example.com',
      password: 'password123',
    })

    response.assertStatus(200)

    const body = response.body().data
    assert.properties(body, ['user', 'token'])
    assert.equal(body.user.email, 'login@example.com')
    assert.isString(body.token)
  })

  test('login rejects wrong password', async ({ client }) => {
    await User.create({
      fullName: 'Wrong Pass',
      email: 'wrong@example.com',
      password: 'correctpassword',
    })

    const response = await client.post('/v1/auth/login').json({
      email: 'wrong@example.com',
      password: 'incorrectpassword',
    })

    response.assertStatus(400)
  })

  test('profile returns authenticated user', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Profile User',
      email: 'profile@example.com',
      password: 'password123',
    })

    const response = await client.get('/v1/account/profile').loginAs(user)

    response.assertStatus(200)

    const body = response.body().data
    assert.equal(body.email, 'profile@example.com')
    assert.equal(body.fullName, 'Profile User')
    assert.isNumber(body.id)
    assert.isString(body.initials)
  })

  test('profile rejects unauthenticated request', async ({ client }) => {
    const response = await client.get('/v1/account/profile')

    response.assertStatus(401)
  })

  test('logout invalidates the token', async ({ client }) => {
    await User.create({
      fullName: 'Logout User',
      email: 'logout@example.com',
      password: 'password123',
    })

    // Login to get a token
    const loginResponse = await client.post('/v1/auth/login').json({
      email: 'logout@example.com',
      password: 'password123',
    })
    const token = loginResponse.body().data.token

    // Logout using the token
    const logoutResponse = await client
      .post('/v1/auth/logout')
      .header('Authorization', `Bearer ${token}`)

    logoutResponse.assertStatus(200)

    // Token should no longer work
    const profileResponse = await client
      .get('/v1/account/profile')
      .header('Authorization', `Bearer ${token}`)

    profileResponse.assertStatus(401)
  })

  test('full auth flow: signup → profile → logout → login → profile', async ({
    client,
    assert,
  }) => {
    // 1. Signup
    const signupResponse = await client.post('/v1/auth/signup').json({
      fullName: 'Flow User',
      email: 'flow@example.com',
      password: 'password123',
      passwordConfirmation: 'password123',
    })
    const signupToken = signupResponse.body().data.token

    // 2. Profile with signup token
    const profileResponse = await client
      .get('/v1/account/profile')
      .header('Authorization', `Bearer ${signupToken}`)

    profileResponse.assertStatus(200)
    assert.equal(profileResponse.body().data.email, 'flow@example.com')

    // 3. Logout
    await client.post('/v1/auth/logout').header('Authorization', `Bearer ${signupToken}`)

    // 4. Login again
    const loginResponse = await client.post('/v1/auth/login').json({
      email: 'flow@example.com',
      password: 'password123',
    })
    const loginToken = loginResponse.body().data.token

    // 5. Profile with new token
    const secondProfile = await client
      .get('/v1/account/profile')
      .header('Authorization', `Bearer ${loginToken}`)

    secondProfile.assertStatus(200)
    assert.equal(secondProfile.body().data.email, 'flow@example.com')
  })
})
