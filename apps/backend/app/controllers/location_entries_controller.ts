import type LocationEntry from '#models/location_entry'
import {
  createEntryValidator,
  updateEntryValidator,
  bulkImportValidator,
} from '#validators/location_entry'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'
import LocationEntryTransformer from '#transformers/location_entry_transformer'
import { DateTime } from 'luxon'

function parseEntryId(raw: unknown): number {
  const id = Number(raw)
  if (!Number.isFinite(id) || id <= 0) {
    throw new errors.E_HTTP_EXCEPTION('Invalid entry id', { status: 400 })
  }
  return id
}

export default class LocationEntriesController {
  /**
   * List all entries for the authenticated user
   */
  async index({ auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const entries = await user.related('locationEntries').query().orderBy('entryDate', 'desc')

    return serialize({
      entries: LocationEntryTransformer.transform(entries),
    })
  }

  /**
   * Create or update a location entry.
   * If an entry already exists on the same date, it is updated (upsert).
   */
  async store({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const data = await request.validateUsing(createEntryValidator)

    const entry = await user.related('locationEntries').updateOrCreate(
      { entryDate: DateTime.fromISO(data.entryDate) },
      {
        countryCode: data.countryCode,
        countryName: data.countryName,
        city: data.city ?? null,
        entryDate: DateTime.fromISO(data.entryDate),
      }
    )

    return serialize({
      entry: LocationEntryTransformer.transform(entry),
    })
  }

  /**
   * Update an existing entry. The (user, entryDate) pair is unique, so when
   * the new date is held by another entry, that other entry is deleted to
   * make room — same upsert-by-date semantics as the create endpoint.
   */
  async update({ auth, params, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const id = parseEntryId(params.id)

    const entry = await user.related('locationEntries').query().where('id', id).firstOrFail()

    const data = await request.validateUsing(updateEntryValidator)

    if (data.entryDate) {
      const newDate = DateTime.fromISO(data.entryDate)
      await user
        .related('locationEntries')
        .query()
        .where('entryDate', newDate.toFormat('yyyy-MM-dd'))
        .whereNot('id', id)
        .delete()
      entry.entryDate = newDate
    }

    if (data.countryCode) entry.countryCode = data.countryCode
    if (data.countryName) entry.countryName = data.countryName
    if (data.city !== undefined) entry.city = data.city ?? null

    await entry.save()

    return serialize({
      entry: LocationEntryTransformer.transform(entry),
    })
  }

  /**
   * Delete an entry
   */
  async destroy({ auth, params, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const id = parseEntryId(params.id)

    const entry = await user.related('locationEntries').query().where('id', id).firstOrFail()

    await entry.delete()

    return serialize({
      message: 'Entry deleted successfully',
    })
  }

  /**
   * Bulk import entries (for importing from guest localStorage)
   */
  async bulkImport({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { entries } = await request.validateUsing(bulkImportValidator)

    const created: LocationEntry[] = []
    for (const entryData of entries) {
      const entry = await user.related('locationEntries').updateOrCreate(
        { entryDate: DateTime.fromISO(entryData.entryDate) },
        {
          countryCode: entryData.countryCode,
          countryName: entryData.countryName,
          city: entryData.city ?? null,
          entryDate: DateTime.fromISO(entryData.entryDate),
        }
      )
      created.push(entry)
    }

    return serialize({
      imported: created.length,
      entries: LocationEntryTransformer.transform(created),
    })
  }
}
