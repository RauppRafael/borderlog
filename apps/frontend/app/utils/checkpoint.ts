import dayjs from 'dayjs'

export interface CheckpointEntry {
  countryCode: string
  countryName: string
  entryDate: string
}

export interface CheckpointSpan {
  entry: CheckpointEntry
  start: dayjs.Dayjs
  days: number
}

/**
 * Calculate spans from checkpoint entries within a date range.
 * Each entry marks "from this date, I'm in this country" until the day before the next entry.
 * Returns an array of spans with the entry, clamped start date, and day count.
 */
export function calculateCheckpointSpans(
  entries: CheckpointEntry[],
  from: dayjs.Dayjs,
  to: dayjs.Dayjs,
): CheckpointSpan[] {
  const sorted = [...entries].sort((a, b) => a.entryDate.localeCompare(b.entryDate))
  const spans: CheckpointSpan[] = []

  for (let i = 0; i < sorted.length; i++) {
    const entry = sorted[i]
    if (!entry) continue
    const nextEntry = sorted[i + 1]

    const entryDate = dayjs(entry.entryDate)
    const entryStart = entryDate.isAfter(from) ? entryDate : from

    let entryEnd = to
    if (nextEntry) {
      const nextDate = dayjs(nextEntry.entryDate).subtract(1, 'day')
      entryEnd = nextDate.isBefore(to) ? nextDate : to
    }

    if (entryStart.isAfter(to) || entryEnd.isBefore(from)) continue

    const days = entryEnd.diff(entryStart, 'day') + 1
    if (days <= 0) continue

    spans.push({ entry, start: entryStart, days })
  }

  return spans
}
