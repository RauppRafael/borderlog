import dayjs from 'dayjs'
import { calculateCheckpointSpans } from '~/utils/checkpoint'

export interface CountrySummary {
  countryCode: string
  countryName: string
  days: number
}

export interface Summary {
  period: {
    from: string
    to: string
  }
  totalDays: number
  countries: CountrySummary[]
}

export type SummaryPeriod = { period: '183d' }
  | { period: '365d' }
  | { year: number }
  | { from: string, to: string }

export function useSummary() {
  const { entries } = useEntries()

  function getSummary(params: SummaryPeriod): Summary {
    const today = dayjs().startOf('day')

    let from = today
    let to = today

    if ('period' in params) {
      from = today.subtract(params.period === '183d' ? 182 : 364, 'day')
    } else if ('year' in params) {
      from = dayjs(`${params.year}-01-01`)
      to = dayjs(`${params.year}-12-31`)
      if (to.isAfter(today)) to = today
    } else {
      from = dayjs(params.from)
      to = dayjs(params.to)
    }

    const daysByCountry: Record<string, { name: string, days: number }> = {}

    for (const { entry, days } of calculateCheckpointSpans(entries.value, from, to)) {
      const existing = daysByCountry[entry.countryCode]
      if (!existing) {
        daysByCountry[entry.countryCode] = { name: entry.countryName, days }
      } else {
        existing.days += days
      }
    }

    const countries = Object.entries(daysByCountry)
      .map(([code, data]) => ({
        countryCode: code,
        countryName: data.name,
        days: data.days,
      }))
      .sort((a, b) => b.days - a.days)

    const totalDays = to.diff(from, 'day') + 1

    return {
      period: {
        from: from.format('YYYY-MM-DD'),
        to: to.format('YYYY-MM-DD'),
      },
      totalDays,
      countries,
    }
  }

  return {
    getSummary,
  }
}
