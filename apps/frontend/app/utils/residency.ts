import type dayjs from 'dayjs'
import type { CheckpointEntry } from './checkpoint'
import { calculateCheckpointSpans } from './checkpoint'

export interface CountryResidency {
  countryCode: string
  countryName: string
  maxDays: number
  windowFrom: string
  windowTo: string
}

/**
 * For each country, find the 365-day rolling window within [from, to]
 * where the user spent the most days. Returns only countries that hit >= 183 days
 * in at least one window, along with the peak window dates.
 *
 * Single sliding window pass — O(totalDays) regardless of country count.
 */
export function findRollingResidencies(
  entries: CheckpointEntry[],
  from: dayjs.Dayjs,
  to: dayjs.Dayjs,
): CountryResidency[] {
  const totalDays = to.diff(from, 'day') + 1
  if (entries.length === 0) return []

  // Build per-day country assignment from checkpoint spans
  const spans = calculateCheckpointSpans(entries, from, to)
  const dailyCountry: (string | null)[] = new Array(totalDays).fill(null)
  const countryNames = new Map<string, string>()

  for (const span of spans) {
    const offset = span.start.diff(from, 'day')
    countryNames.set(span.entry.countryCode, span.entry.countryName)
    for (let d = 0; d < span.days; d++) {
      const idx = offset + d
      if (idx >= 0 && idx < totalDays) {
        dailyCountry[idx] = span.entry.countryCode
      }
    }
  }

  // Short periods act as their own window
  const windowSize = Math.min(365, totalDays)

  // Initialize counts for the first window [0, 364]
  const counts = new Map<string, number>()
  for (let i = 0; i < windowSize; i++) {
    const cc = dailyCountry[i]
    if (cc) counts.set(cc, (counts.get(cc) ?? 0) + 1)
  }

  // Seed per-country max from the first window
  const maxDays = new Map<string, number>()
  const maxStart = new Map<string, number>()
  for (const [cc, count] of counts) {
    maxDays.set(cc, count)
    maxStart.set(cc, 0)
  }

  // Slide window one day at a time — only touch the two affected countries
  for (let start = 1; start + windowSize <= totalDays; start++) {
    const leaving = dailyCountry[start - 1]
    const entering = dailyCountry[start + windowSize - 1]

    if (leaving) {
      counts.set(leaving, (counts.get(leaving) ?? 0) - 1)
    }

    if (entering) {
      const newCount = (counts.get(entering) ?? 0) + 1
      counts.set(entering, newCount)
      if (newCount > (maxDays.get(entering) ?? 0)) {
        maxDays.set(entering, newCount)
        maxStart.set(entering, start)
      }
    }
  }

  // Collect countries that hit the 183 day threshold
  const results: CountryResidency[] = []
  for (const [cc, peak] of maxDays) {
    if (peak >= 183) {
      const start = maxStart.get(cc) ?? 0
      results.push({
        countryCode: cc,
        countryName: countryNames.get(cc) || cc,
        maxDays: peak,
        windowFrom: from.add(start, 'day').format('YYYY-MM-DD'),
        windowTo: from.add(start + windowSize - 1, 'day').format('YYYY-MM-DD'),
      })
    }
  }

  return results
}
