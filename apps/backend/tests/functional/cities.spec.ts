import { test } from '@japa/runner'

test.group('Cities — public lookup', () => {
  test('returns cities and popular list for a valid country', async ({ client, assert }) => {
    const response = await client.get('/v1/cities/BR')

    response.assertStatus(200)

    const body = response.body().data
    assert.equal(body.countryCode, 'BR')
    assert.isArray(body.cities)
    assert.isArray(body.popular)
    assert.isAbove(body.cities.length, 0)
    assert.isAbove(body.popular.length, 0)
  })

  test('country code is case-insensitive', async ({ client, assert }) => {
    const response = await client.get('/v1/cities/br')

    response.assertStatus(200)
    assert.equal(response.body().data.countryCode, 'BR')
  })

  test('returns empty arrays for country without city data', async ({ client, assert }) => {
    // AQ (Antarctica) is unlikely to have city data
    const response = await client.get('/v1/cities/AQ')

    response.assertStatus(200)

    const body = response.body().data
    assert.isArray(body.cities)
    assert.isArray(body.popular)
  })

  test('rejects invalid country code format', async ({ client }) => {
    const response = await client.get('/v1/cities/BRAZIL')
    response.assertStatus(400)
  })

  test('rejects single character code', async ({ client }) => {
    const response = await client.get('/v1/cities/B')
    response.assertStatus(400)
  })

  test('does not require authentication', async ({ client }) => {
    // No token — should still work
    const response = await client.get('/v1/cities/US')
    response.assertStatus(200)
  })
})
