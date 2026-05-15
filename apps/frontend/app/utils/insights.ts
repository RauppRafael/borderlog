import dayjs from 'dayjs'
import { calculateCheckpointSpans, type CheckpointEntry } from './checkpoint'

export type InsightEntry = CheckpointEntry

/** Days in a year after which someone is treated as tax resident. */
export const RESIDENCY_DAYS = 183
/** Max days you can spend in a country while remaining non-resident. */
const MAX_NON_RESIDENT_DAYS = RESIDENCY_DAYS - 1 // 182
/** How much buffer we aim for when suggesting a return date. */
const RETURN_HEADROOM_DAYS = 30
/** We only surface insights once the user is within one month of the limit. */
const INSIGHT_MIN_DAYS = RESIDENCY_DAYS - RETURN_HEADROOM_DAYS // 153

export interface HeadroomMilestone {
  date: string
  daysAvailable: number
}

export interface CountryInsight {
  countryCode: string
  countryName: string
  daysInWindow: number
  daysRemaining: number
  isResident: boolean
  severity: 'critical' | 'warning' | 'resident'
  returnDate: string | null
  returnDaysAvailable: number
  milestones: HeadroomMilestone[]
  futureDaysPlanned: number
}

/**
 * Generic per-country detail used by the country popover.
 * Built from the current period summary plus the rolling 365-day window.
 */
export interface CountryDetail {
  countryCode: string
  countryName: string
  daysInPeriod: number
  percentOfPeriod: number
  periodLabel: string
  rollingDays: number
  daysToThreshold: number
  isResident: boolean
  residencyWindow: { from: string, to: string } | null
  futureDaysPlanned: number
  milestones: HeadroomMilestone[]
}

/**
 * Calculate when the user recovers 7/14/30/60/90 days of headroom in the rolling
 * 365-day window — i.e., the future dates when old days fall off and the available
 * budget grows back. Returns an empty array when the country isn't close enough to
 * the threshold for any milestone to apply.
 */
export function calculateHeadroomMilestones(
  dates: string[],
  daysInWindow: number,
  today: dayjs.Dayjs,
): HeadroomMilestone[] {
  const milestones: HeadroomMilestone[] = []
  const sortedDates = [...dates].sort()
  for (const target of [7, 14, 30, 60, 90]) {
    const neededCount = MAX_NON_RESIDENT_DAYS - target
    const toFallOff = daysInWindow - neededCount
    if (toFallOff > 0 && toFallOff <= sortedDates.length) {
      const pivot = sortedDates[toFallOff - 1]
      if (!pivot) continue
      const date = dayjs(pivot).add(365, 'day').format('YYYY-MM-DD')
      if (dayjs(date).isAfter(today)) {
        milestones.push({ date, daysAvailable: target })
      }
    }
  }
  return milestones
}

/**
 * Expand checkpoint entries into individual dates per country within a date range.
 * Each entry marks "from this date, I'm in this country" until the day before the next entry.
 */
export function getDatesPerCountry(
  entries: InsightEntry[],
  from: dayjs.Dayjs,
  to: dayjs.Dayjs,
): Map<string, { countryName: string, dates: string[] }> {
  const result = new Map<string, { countryName: string, dates: string[] }>()

  for (const { entry, start, days } of calculateCheckpointSpans(entries, from, to)) {
    if (!result.has(entry.countryCode)) {
      result.set(entry.countryCode, { countryName: entry.countryName, dates: [] })
    }

    const countryData = result.get(entry.countryCode)
    if (!countryData) continue
    for (let d = 0; d < days; d++) {
      countryData.dates.push(start.add(d, 'day').format('YYYY-MM-DD'))
    }
  }

  return result
}

/**
 * Compute tax residency insights from entries.
 * @param entries - All entries (past and future)
 * @param referenceDate - The "today" date to calculate from (defaults to actual today)
 */
export function computeInsights(entries: InsightEntry[], referenceDate?: dayjs.Dayjs): CountryInsight[] {
  if (entries.length === 0) return []

  const today = (referenceDate ?? dayjs()).startOf('day')
  const windowStart = today.subtract(364, 'day')

  // Get days per country in the rolling 365-day window
  const countryDates = getDatesPerCountry(entries, windowStart, today)

  // Calculate future days planned — only count days between consecutive future entries
  // (don't extend the last future entry indefinitely)
  const futureDaysMap = new Map<string, number>()
  const sorted = [...entries].sort((a, b) => a.entryDate.localeCompare(b.entryDate))
  for (let i = 0; i < sorted.length; i++) {
    const entry = sorted[i]
    if (!entry) continue
    const entryDate = dayjs(entry.entryDate)
    if (!entryDate.isAfter(today)) continue

    const nextEntry = sorted[i + 1]
    if (!nextEntry) break

    const nextDate = dayjs(nextEntry.entryDate)
    const days = nextDate.diff(entryDate, 'day')
    if (days > 0) {
      futureDaysMap.set(entry.countryCode, (futureDaysMap.get(entry.countryCode) ?? 0) + days)
    }
  }

  const insights: CountryInsight[] = []

  for (const [countryCode, data] of countryDates) {
    const daysInWindow = data.dates.length
    if (daysInWindow < INSIGHT_MIN_DAYS) continue

    const daysRemaining = Math.max(0, MAX_NON_RESIDENT_DAYS - daysInWindow)
    const isResident = daysInWindow >= RESIDENCY_DAYS

    let severity: CountryInsight['severity']
    if (isResident) {
      severity = 'resident'
    } else if (daysRemaining <= 10) {
      severity = 'critical'
    } else {
      severity = 'warning'
    }

    // Return date: when have enough days fallen off to leave RETURN_HEADROOM_DAYS of slack?
    let returnDate: string | null = null
    let returnDaysAvailable = 0

    const sortedDates = [...data.dates].sort()
    const returnTargetCount = MAX_NON_RESIDENT_DAYS - RETURN_HEADROOM_DAYS
    const daysToFallOff = daysInWindow - returnTargetCount

    if (daysToFallOff > 0 && sortedDates.length >= daysToFallOff) {
      const pivotDate = sortedDates[daysToFallOff - 1]
      returnDate = dayjs(pivotDate).add(365, 'day').format('YYYY-MM-DD')
      returnDaysAvailable = RETURN_HEADROOM_DAYS
    }

    const milestones = calculateHeadroomMilestones(sortedDates, daysInWindow, today)

    const futureDaysPlanned = futureDaysMap.get(countryCode) ?? 0

    insights.push({
      countryCode,
      countryName: data.countryName,
      daysInWindow,
      daysRemaining,
      isResident,
      severity,
      returnDate,
      returnDaysAvailable,
      milestones,
      futureDaysPlanned,
    })
  }

  const severityOrder = { resident: 0, critical: 1, warning: 2 }
  insights.sort((a, b) => {
    const diff = severityOrder[a.severity] - severityOrder[b.severity]
    if (diff !== 0) return diff
    return b.daysInWindow - a.daysInWindow
  })

  return insights
}
