/**
 * Lazy fetcher + per-process cache for the cities of a given country.
 *
 * The full list of cities is intentionally NOT bundled with the frontend.
 * Cities are fetched on demand from `GET /v1/cities/:countryCode` and
 * cached in a module-level Map keyed by uppercase country code so subsequent
 * lookups (e.g. when re-opening the picker) skip the network round-trip.
 *
 * In-flight requests are also cached so concurrent callers reuse the same
 * promise instead of triggering duplicate requests.
 *
 * The response also carries a short `popular` list (top-N by population) so
 * the picker can render a small starter list on click without paying the
 * cost of mounting thousands of items, then swap to the full list once the
 * user starts typing.
 */
export type CityData = {
  cities: string[]
  popular: string[]
}

const EMPTY: CityData = { cities: [], popular: [] }

const citiesCache = new Map<string, CityData>()
const inflight = new Map<string, Promise<CityData>>()

export function useCities() {
  const api = useApi()

  function normalize(countryCode: string | null | undefined): string | null {
    if (!countryCode) return null
    const trimmed = countryCode.trim().toUpperCase()
    return trimmed.length === 2 ? trimmed : null
  }

  async function fetchCities(countryCode: string): Promise<CityData> {
    const code = normalize(countryCode)
    if (!code) return EMPTY

    const cached = citiesCache.get(code)
    if (cached) return cached

    const pending = inflight.get(code)
    if (pending) return pending

    const promise = (async () => {
      try {
        const result = (await api.request('cities.index', { params: { countryCode: code } })).data
        const data: CityData = {
          cities: result.cities ?? [],
          popular: result.popular ?? [],
        }
        citiesCache.set(code, data)
        return data
      } finally {
        inflight.delete(code)
      }
    })()

    inflight.set(code, promise)
    return promise
  }

  function getCached(countryCode: string | null | undefined): CityData | null {
    const code = normalize(countryCode)
    if (!code) return null
    return citiesCache.get(code) ?? null
  }

  return {
    fetchCities,
    getCached,
  }
}
