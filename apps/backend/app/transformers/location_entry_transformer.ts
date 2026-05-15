import type LocationEntry from '#models/location_entry'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class LocationEntryTransformer extends BaseTransformer<LocationEntry> {
  toObject() {
    return {
      id: this.resource.id,
      countryCode: this.resource.countryCode,
      countryName: this.resource.countryName,
      city: this.resource.city,
      entryDate: this.resource.entryDate.toFormat('yyyy-MM-dd'),
      createdAt: this.resource.createdAt.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
      updatedAt: this.resource.updatedAt?.toFormat("yyyy-MM-dd'T'HH:mm:ss") ?? null,
    }
  }
}
