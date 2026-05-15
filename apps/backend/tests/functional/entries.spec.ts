import { test } from '@japa/runner'
import User from '#models/user'
import LocationEntry from '#models/location_entry'
import testUtils from '@adonisjs/core/services/test_utils'
import { DateTime } from 'luxon'

interface EntryJson {
  id: number
  countryCode: string
  countryName: string
  city: string | null
  entryDate: string
  createdAt: string
  updatedAt: string | null
}

test.group('Entries — CRUD', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('list entries returns empty for new user', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Empty User',
      email: 'empty@example.com',
      password: 'password123',
    })

    const response = await client.get('/v1/entries').loginAs(user)

    response.assertStatus(200)

    const body = response.body().data as { entries: EntryJson[] }
    assert.deepEqual(body.entries, [])
  })

  test('create entry returns the entry', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Creator',
      email: 'creator@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/entries').loginAs(user).json({
      countryCode: 'BR',
      countryName: 'Brazil',
      city: 'São Paulo',
      entryDate: '2026-03-15',
    })

    response.assertStatus(200)

    const { entry } = response.body().data as { entry: EntryJson }
    assert.equal(entry.countryCode, 'BR')
    assert.equal(entry.countryName, 'Brazil')
    assert.equal(entry.city, 'São Paulo')
    assert.equal(entry.entryDate, '2026-03-15')
    assert.isNumber(entry.id)
    assert.isString(entry.createdAt)
  })

  test('create entry without city sets null', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'No City',
      email: 'nocity@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/entries').loginAs(user).json({
      countryCode: 'DE',
      countryName: 'Germany',
      entryDate: '2026-04-01',
    })

    response.assertStatus(200)

    const { entry } = response.body().data as { entry: EntryJson }
    assert.isNull(entry.city)
  })

  test('create entry validates country code format', async ({ client }) => {
    const user = await User.create({
      fullName: 'Bad Code',
      email: 'badcode@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/entries').loginAs(user).json({
      countryCode: 'brazil',
      countryName: 'Brazil',
      entryDate: '2026-03-15',
    })

    response.assertStatus(422)
  })

  test('create entry validates date format', async ({ client }) => {
    const user = await User.create({
      fullName: 'Bad Date',
      email: 'baddate@example.com',
      password: 'password123',
    })

    const response = await client.post('/v1/entries').loginAs(user).json({
      countryCode: 'BR',
      countryName: 'Brazil',
      entryDate: 'March 15, 2026',
    })

    response.assertStatus(422)
  })

  test('list entries returns them sorted by date descending', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Lister',
      email: 'lister@example.com',
      password: 'password123',
    })

    await LocationEntry.createMany([
      {
        userId: user.id,
        countryCode: 'BR',
        countryName: 'Brazil',
        entryDate: DateTime.fromISO('2026-01-10'),
      },
      {
        userId: user.id,
        countryCode: 'DE',
        countryName: 'Germany',
        entryDate: DateTime.fromISO('2026-03-20'),
      },
      {
        userId: user.id,
        countryCode: 'JP',
        countryName: 'Japan',
        entryDate: DateTime.fromISO('2026-02-15'),
      },
    ])

    const response = await client.get('/v1/entries').loginAs(user)

    response.assertStatus(200)

    const { entries } = response.body().data as { entries: EntryJson[] }
    assert.lengthOf(entries, 3)
    assert.equal(entries[0]?.countryCode, 'DE')
    assert.equal(entries[1]?.countryCode, 'JP')
    assert.equal(entries[2]?.countryCode, 'BR')
  })

  test('update entry changes fields', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Updater',
      email: 'updater@example.com',
      password: 'password123',
    })

    const entry = await LocationEntry.create({
      userId: user.id,
      countryCode: 'BR',
      countryName: 'Brazil',
      city: 'Rio',
      entryDate: DateTime.fromISO('2026-03-15'),
    })

    const response = await client.put(`/v1/entries/${entry.id}`).loginAs(user).json({
      city: 'São Paulo',
      countryCode: 'BR',
      countryName: 'Brazil',
    })

    response.assertStatus(200)

    const body = response.body().data as { entry: EntryJson }
    assert.equal(body.entry.city, 'São Paulo')
  })

  test('update entry rejects other users entry', async ({ client }) => {
    const owner = await User.create({
      fullName: 'Owner',
      email: 'owner@example.com',
      password: 'password123',
    })

    const intruder = await User.create({
      fullName: 'Intruder',
      email: 'intruder@example.com',
      password: 'password123',
    })

    const entry = await LocationEntry.create({
      userId: owner.id,
      countryCode: 'BR',
      countryName: 'Brazil',
      entryDate: DateTime.fromISO('2026-03-15'),
    })

    const response = await client.put(`/v1/entries/${entry.id}`).loginAs(intruder).json({
      city: 'Hacked',
    })

    response.assertStatus(404)
  })

  test('delete entry removes it', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Deleter',
      email: 'deleter@example.com',
      password: 'password123',
    })

    const entry = await LocationEntry.create({
      userId: user.id,
      countryCode: 'BR',
      countryName: 'Brazil',
      entryDate: DateTime.fromISO('2026-03-15'),
    })

    const deleteResponse = await client.delete(`/v1/entries/${entry.id}`).loginAs(user)
    deleteResponse.assertStatus(200)

    const listResponse = await client.get('/v1/entries').loginAs(user)
    const body = listResponse.body().data as { entries: EntryJson[] }
    assert.lengthOf(body.entries, 0)
  })

  test('delete entry rejects other users entry', async ({ client }) => {
    const owner = await User.create({
      fullName: 'Owner',
      email: 'owner2@example.com',
      password: 'password123',
    })

    const intruder = await User.create({
      fullName: 'Intruder',
      email: 'intruder2@example.com',
      password: 'password123',
    })

    const entry = await LocationEntry.create({
      userId: owner.id,
      countryCode: 'BR',
      countryName: 'Brazil',
      entryDate: DateTime.fromISO('2026-03-15'),
    })

    const response = await client.delete(`/v1/entries/${entry.id}`).loginAs(intruder)
    response.assertStatus(404)
  })

  test('entries require authentication', async ({ client }) => {
    const getResponse = await client.get('/v1/entries')
    getResponse.assertStatus(401)

    const postResponse = await client.post('/v1/entries').json({
      countryCode: 'BR',
      countryName: 'Brazil',
      entryDate: '2026-03-15',
    })
    postResponse.assertStatus(401)
  })
})

test.group('Entries — bulk import', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('bulk import creates multiple entries', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Importer',
      email: 'importer@example.com',
      password: 'password123',
    })

    const response = await client
      .post('/v1/entries/bulk')
      .loginAs(user)
      .json({
        entries: [
          { countryCode: 'BR', countryName: 'Brazil', entryDate: '2026-01-10' },
          { countryCode: 'DE', countryName: 'Germany', entryDate: '2026-02-15' },
          { countryCode: 'JP', countryName: 'Japan', city: 'Tokyo', entryDate: '2026-03-20' },
        ],
      })

    response.assertStatus(200)

    const body = response.body().data as { imported: number; entries: EntryJson[] }
    assert.equal(body.imported, 3)
    assert.lengthOf(body.entries, 3)
  })

  test('bulk import upserts on same date', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Upserter',
      email: 'upserter@example.com',
      password: 'password123',
    })

    // Create an existing entry
    await LocationEntry.create({
      userId: user.id,
      countryCode: 'BR',
      countryName: 'Brazil',
      entryDate: DateTime.fromISO('2026-01-10'),
    })

    // Bulk import with same date but different country
    const response = await client
      .post('/v1/entries/bulk')
      .loginAs(user)
      .json({
        entries: [
          { countryCode: 'DE', countryName: 'Germany', entryDate: '2026-01-10' },
          { countryCode: 'JP', countryName: 'Japan', entryDate: '2026-02-15' },
        ],
      })

    response.assertStatus(200)

    const importBody = response.body().data as { imported: number }
    assert.equal(importBody.imported, 2)

    // Should have 2 entries total (one upserted, one new)
    const listResponse = await client.get('/v1/entries').loginAs(user)
    const { entries } = listResponse.body().data as { entries: EntryJson[] }
    assert.lengthOf(entries, 2)

    // The upserted entry should now be Germany
    const janEntry = entries.find((entry) => entry.entryDate === '2026-01-10')
    assert.isDefined(janEntry)
    assert.equal(janEntry?.countryCode, 'DE')
  })

  test('bulk import with duplicate dates in same batch deduplicates', async ({
    client,
    assert,
  }) => {
    const user = await User.create({
      fullName: 'Deduper',
      email: 'deduper@example.com',
      password: 'password123',
    })

    const response = await client
      .post('/v1/entries/bulk')
      .loginAs(user)
      .json({
        entries: [
          { countryCode: 'BR', countryName: 'Brazil', entryDate: '2026-01-10' },
          { countryCode: 'DE', countryName: 'Germany', entryDate: '2026-01-10' },
        ],
      })

    response.assertStatus(200)

    // Last write wins — Germany should overwrite Brazil on the same date
    const listResponse = await client.get('/v1/entries').loginAs(user)
    const { entries } = listResponse.body().data as { entries: EntryJson[] }
    assert.lengthOf(entries, 1)
    assert.equal(entries[0]?.countryCode, 'DE')
  })

  test('bulk import rejects payloads above the 10000-entry cap', async ({ client }) => {
    const user = await User.create({
      fullName: 'Spammer',
      email: 'spammer@example.com',
      password: 'password123',
    })

    const baseDate = '2000-01-01'
    const entries = Array.from({ length: 10001 }, (_, index) => ({
      countryCode: 'BR',
      countryName: 'Brazil',
      // Stagger dates so the upsert path doesn't collapse them — we want the
      // validator to reject before the controller even runs.
      entryDate: `${2000 + Math.floor(index / 365)}-01-01`,
    }))
    // Distinct first date so the array starts clean
    entries[0] = { countryCode: 'BR', countryName: 'Brazil', entryDate: baseDate }

    const response = await client.post('/v1/entries/bulk').loginAs(user).json({ entries })

    response.assertStatus(422)
  })

  test('bulk import mirrors guest → account flow', async ({ client, assert }) => {
    // Simulate: user adds entries as guest, then signs up and imports
    const guestEntries = [
      { countryCode: 'BR', countryName: 'Brazil', city: 'São Paulo', entryDate: '2026-01-05' },
      { countryCode: 'DE', countryName: 'Germany', city: 'Berlin', entryDate: '2026-02-10' },
      { countryCode: 'BR', countryName: 'Brazil', city: 'Rio', entryDate: '2026-03-15' },
    ]

    // 1. Signup
    const signupResponse = await client.post('/v1/auth/signup').json({
      fullName: 'Guest Import',
      email: 'guest-import@example.com',
      password: 'password123',
      passwordConfirmation: 'password123',
    })
    const token = signupResponse.body().data.token

    // 2. Bulk import with the token
    const importResponse = await client
      .post('/v1/entries/bulk')
      .header('Authorization', `Bearer ${token}`)
      .json({ entries: guestEntries })

    importResponse.assertStatus(200)

    const importBody = importResponse.body().data as { imported: number }
    assert.equal(importBody.imported, 3)

    // 3. List entries to verify
    const listResponse = await client.get('/v1/entries').header('Authorization', `Bearer ${token}`)

    const { entries } = listResponse.body().data as { entries: EntryJson[] }
    assert.lengthOf(entries, 3)

    // Entries should be sorted descending by date
    assert.equal(entries[0]?.entryDate, '2026-03-15')
    assert.equal(entries[1]?.entryDate, '2026-02-10')
    assert.equal(entries[2]?.entryDate, '2026-01-05')
  })
})

test.group('Entries — upsert and date conflicts', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('create entry on existing date upserts instead of failing', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Upserter',
      email: 'upsert-create@example.com',
      password: 'password123',
    })

    // Create initial entry
    await client.post('/v1/entries').loginAs(user).json({
      countryCode: 'BR',
      countryName: 'Brazil',
      city: 'São Paulo',
      entryDate: '2026-03-15',
    })

    // Create another entry on the same date — should upsert
    const response = await client.post('/v1/entries').loginAs(user).json({
      countryCode: 'DE',
      countryName: 'Germany',
      city: 'Berlin',
      entryDate: '2026-03-15',
    })

    response.assertStatus(200)

    const { entry } = response.body().data as { entry: EntryJson }
    assert.equal(entry.countryCode, 'DE')
    assert.equal(entry.city, 'Berlin')
    assert.equal(entry.entryDate, '2026-03-15')

    // Should still have only 1 entry
    const listResponse = await client.get('/v1/entries').loginAs(user)
    const { entries } = listResponse.body().data as { entries: EntryJson[] }
    assert.lengthOf(entries, 1)
  })

  test('update entry date to a taken date replaces the other entry', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Conflict User',
      email: 'conflict@example.com',
      password: 'password123',
    })

    await LocationEntry.createMany([
      {
        userId: user.id,
        countryCode: 'BR',
        countryName: 'Brazil',
        entryDate: DateTime.fromISO('2026-01-10'),
      },
      {
        userId: user.id,
        countryCode: 'DE',
        countryName: 'Germany',
        entryDate: DateTime.fromISO('2026-01-20'),
      },
    ])

    const listResponse = await client.get('/v1/entries').loginAs(user)
    const { entries } = listResponse.body().data as { entries: EntryJson[] }
    const germanyEntry = entries.find((entry) => entry.countryCode === 'DE')
    const brazilEntry = entries.find((entry) => entry.countryCode === 'BR')
    assert.isDefined(germanyEntry)
    assert.isDefined(brazilEntry)

    // Move Germany's date to Brazil's date — Brazil should be displaced.
    const response = await client
      .put(`/v1/entries/${germanyEntry?.id}`)
      .loginAs(user)
      .json({ entryDate: '2026-01-10' })

    response.assertStatus(200)

    const updated = response.body().data.entry as EntryJson
    assert.equal(updated.id, germanyEntry?.id)
    assert.equal(updated.countryCode, 'DE')
    assert.equal(updated.entryDate, '2026-01-10')

    // Brazil entry was deleted; Germany now owns 2026-01-10.
    const after = await client.get('/v1/entries').loginAs(user)
    const remaining = (after.body().data as { entries: EntryJson[] }).entries
    assert.lengthOf(remaining, 1)
    assert.equal(remaining[0]?.id, germanyEntry?.id)
  })

  test('update entry date to its own date succeeds', async ({ client }) => {
    const user = await User.create({
      fullName: 'Self Update',
      email: 'selfupdate@example.com',
      password: 'password123',
    })

    const entry = await LocationEntry.create({
      userId: user.id,
      countryCode: 'BR',
      countryName: 'Brazil',
      entryDate: DateTime.fromISO('2026-01-10'),
    })

    // Update the same entry with the same date + new city — should not conflict
    const response = await client.put(`/v1/entries/${entry.id}`).loginAs(user).json({
      entryDate: '2026-01-10',
      city: 'Rio',
    })

    response.assertStatus(200)
  })

  test('update entry date to an unused date succeeds', async ({ client, assert }) => {
    const user = await User.create({
      fullName: 'Date Mover',
      email: 'datemover@example.com',
      password: 'password123',
    })

    const entry = await LocationEntry.create({
      userId: user.id,
      countryCode: 'BR',
      countryName: 'Brazil',
      entryDate: DateTime.fromISO('2026-01-10'),
    })

    const response = await client.put(`/v1/entries/${entry.id}`).loginAs(user).json({
      entryDate: '2026-02-15',
    })

    response.assertStatus(200)

    const { entry: updated } = response.body().data as { entry: EntryJson }
    assert.equal(updated.entryDate, '2026-02-15')
  })

  test('date conflict check is scoped to the same user', async ({ client }) => {
    const userA = await User.create({
      fullName: 'User A',
      email: 'conflict-a@example.com',
      password: 'password123',
    })

    const userB = await User.create({
      fullName: 'User B',
      email: 'conflict-b@example.com',
      password: 'password123',
    })

    // User A has an entry on Jan 10
    await LocationEntry.create({
      userId: userA.id,
      countryCode: 'BR',
      countryName: 'Brazil',
      entryDate: DateTime.fromISO('2026-01-10'),
    })

    // User B creates an entry on the same date — should succeed
    const response = await client.post('/v1/entries').loginAs(userB).json({
      countryCode: 'DE',
      countryName: 'Germany',
      entryDate: '2026-01-10',
    })

    response.assertStatus(200)
  })
})
