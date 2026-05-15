import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/core'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'cities')

type CityData = {
  cities: string[]
  popular: string[]
}

const EMPTY: CityData = { cities: [], popular: [] }

/**
 * Per-process cache so we only read each country file once.
 * Each file is small (<300KB) and immutable, so caching is safe.
 */
const cache = new Map<string, CityData>()

async function loadCities(countryCode: string): Promise<CityData> {
  const cached = cache.get(countryCode)
  if (cached) return cached

  try {
    const raw = await readFile(join(DATA_DIR, `${countryCode}.json`), 'utf-8')
    const data = JSON.parse(raw) as CityData
    cache.set(countryCode, data)
    return data
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      cache.set(countryCode, EMPTY)
      return EMPTY
    }
    throw error
  }
}

export default class CitiesController {
  /**
   * List all known cities for a given ISO 3166-1 alpha-2 country code,
   * along with a short list of the most populous ("popular") cities.
   * Public route — used by the picker on both authenticated and guest flows.
   */
  async index({ params, serialize }: HttpContext) {
    const raw = typeof params.countryCode === 'string' ? params.countryCode : ''
    const countryCode = raw.toUpperCase()

    if (countryCode.length !== 2 || !/^[A-Z]{2}$/.test(countryCode)) {
      throw new errors.E_HTTP_EXCEPTION('Invalid country code', { status: 400 })
    }

    const { cities, popular } = await loadCities(countryCode)

    return serialize({
      countryCode,
      cities,
      popular,
    })
  }
}
