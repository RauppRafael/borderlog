import vine from '@vinejs/vine'

/**
 * Validator for creating a new location entry
 */
export const createEntryValidator = vine.create({
  countryCode: vine.string().minLength(2).maxLength(2).toUpperCase(),
  countryName: vine.string().maxLength(100),
  city: vine.string().maxLength(100).nullable().optional(),
  entryDate: vine.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

/**
 * Validator for updating a location entry
 */
export const updateEntryValidator = vine.create({
  countryCode: vine.string().minLength(2).maxLength(2).toUpperCase().optional(),
  countryName: vine.string().maxLength(100).optional(),
  city: vine.string().maxLength(100).nullable().optional(),
  entryDate: vine
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
})

/**
 * Validator for bulk importing entries (e.g., from guest localStorage)
 */
export const bulkImportValidator = vine.create({
  entries: vine
    .array(
      vine.object({
        countryCode: vine.string().minLength(2).maxLength(2).toUpperCase(),
        countryName: vine.string().maxLength(100),
        city: vine.string().maxLength(100).nullable().optional(),
        entryDate: vine.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
    )
    .maxLength(10000),
})
