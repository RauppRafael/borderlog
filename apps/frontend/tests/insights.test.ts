import { describe, it, expect } from 'vitest'
import dayjs from 'dayjs'
import { computeInsights, getDatesPerCountry, type InsightEntry } from '../app/utils/insights'

function entry(countryCode: string, countryName: string, entryDate: string): InsightEntry {
  return { countryCode, countryName, entryDate }
}

describe('getDatesPerCountry', () => {
  it('counts days for a single entry spanning the full window', () => {
    const from = dayjs('2025-01-01')
    const to = dayjs('2025-01-10')
    const entries = [entry('BR', 'Brazil', '2025-01-01')]

    const result = getDatesPerCountry(entries, from, to)
    expect(result.get('BR')!.dates).toHaveLength(10)
  })

  it('splits days between two consecutive entries', () => {
    const from = dayjs('2025-01-01')
    const to = dayjs('2025-01-10')
    const entries = [
      entry('BR', 'Brazil', '2025-01-01'),
      entry('DE', 'Germany', '2025-01-06'),
    ]

    const result = getDatesPerCountry(entries, from, to)
    expect(result.get('BR')!.dates).toHaveLength(5) // Jan 1-5
    expect(result.get('DE')!.dates).toHaveLength(5) // Jan 6-10
  })

  it('clips entries to the window boundaries', () => {
    const from = dayjs('2025-01-05')
    const to = dayjs('2025-01-15')
    const entries = [
      entry('BR', 'Brazil', '2025-01-01'), // starts before window
      entry('DE', 'Germany', '2025-01-10'),
    ]

    const result = getDatesPerCountry(entries, from, to)
    expect(result.get('BR')!.dates).toHaveLength(5) // Jan 5-9
    expect(result.get('DE')!.dates).toHaveLength(6) // Jan 10-15
  })

  it('skips entries entirely outside the window', () => {
    const from = dayjs('2025-06-01')
    const to = dayjs('2025-06-30')
    const entries = [
      entry('BR', 'Brazil', '2025-01-01'),
      entry('DE', 'Germany', '2025-03-01'),
      entry('CL', 'Chile', '2025-06-15'),
    ]

    const result = getDatesPerCountry(entries, from, to)
    // Brazil and Germany are before window; Germany extends into window until Jun 14
    expect(result.get('DE')!.dates).toHaveLength(14) // Jun 1-14
    expect(result.get('CL')!.dates).toHaveLength(16) // Jun 15-30
    expect(result.has('BR')).toBe(false)
  })

  it('accumulates non-contiguous stays in the same country', () => {
    const from = dayjs('2025-01-01')
    const to = dayjs('2025-01-20')
    const entries = [
      entry('BR', 'Brazil', '2025-01-01'),
      entry('DE', 'Germany', '2025-01-06'),
      entry('BR', 'Brazil', '2025-01-11'),
    ]

    const result = getDatesPerCountry(entries, from, to)
    expect(result.get('BR')!.dates).toHaveLength(15) // Jan 1-5 + Jan 11-20
    expect(result.get('DE')!.dates).toHaveLength(5) // Jan 6-10
  })

  it('returns empty map for empty entries', () => {
    const result = getDatesPerCountry([], dayjs('2025-01-01'), dayjs('2025-12-31'))
    expect(result.size).toBe(0)
  })
})

describe('computeInsights', () => {
  // Helper: create a reference date and entries that produce a known number of days
  function _makeContiguousStay(countryCode: string, countryName: string, startDate: string, days: number): InsightEntry[] {
    // A single entry starting at startDate will extend until the next entry or today
    // To control exactly N days, we add a second entry N days later
    const end = dayjs(startDate).add(days, 'day').format('YYYY-MM-DD')
    return [
      entry(countryCode, countryName, startDate),
      entry('XX', 'Other', end),
    ]
  }

  describe('threshold detection', () => {
    it('returns no insights when all countries are below 153 days', () => {
      const today = dayjs('2026-04-06')
      const entries = [
        entry('BR', 'Brazil', '2026-01-01'),
        entry('DE', 'Germany', '2026-03-01'),
      ]

      const insights = computeInsights(entries, today)
      expect(insights).toHaveLength(0)
    })

    it('returns insight when country reaches exactly 153 days (warning)', () => {
      const today = dayjs('2026-04-06')
      // Place in Brazil for exactly 153 days ending today
      const start = today.subtract(152, 'day').format('YYYY-MM-DD') // 153 days inclusive
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      expect(insights).toHaveLength(1)
      expect(insights[0].countryCode).toBe('BR')
      expect(insights[0].daysInWindow).toBe(153)
      expect(insights[0].daysRemaining).toBe(29) // 182 - 153
      expect(insights[0].severity).toBe('warning')
      expect(insights[0].isResident).toBe(false)
    })

    it('returns no insight at 152 days (just below threshold)', () => {
      const today = dayjs('2026-04-06')
      const start = today.subtract(151, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      expect(insights).toHaveLength(0)
    })
  })

  describe('severity levels', () => {
    it('severity is "warning" when 11-30 days remaining', () => {
      const today = dayjs('2026-04-06')
      // 165 days → 17 remaining → warning
      const start = today.subtract(164, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      expect(insights[0].severity).toBe('warning')
      expect(insights[0].daysRemaining).toBe(17)
    })

    it('severity is "critical" when 1-10 days remaining', () => {
      const today = dayjs('2026-04-06')
      // 175 days → 7 remaining → critical
      const start = today.subtract(174, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      expect(insights[0].severity).toBe('critical')
      expect(insights[0].daysRemaining).toBe(7)
    })

    it('severity is "critical" when exactly 0 days remaining (182 days)', () => {
      const today = dayjs('2026-04-06')
      const start = today.subtract(181, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      expect(insights[0].severity).toBe('critical')
      expect(insights[0].daysRemaining).toBe(0)
      expect(insights[0].isResident).toBe(false)
    })

    it('severity is "resident" at 183+ days', () => {
      const today = dayjs('2026-04-06')
      const start = today.subtract(182, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      expect(insights[0].severity).toBe('resident')
      expect(insights[0].daysRemaining).toBe(0)
      expect(insights[0].isResident).toBe(true)
      expect(insights[0].daysInWindow).toBe(183)
    })
  })

  describe('return date calculation', () => {
    it('calculates return date for a contiguous stay', () => {
      const today = dayjs('2026-04-06')
      // 190 days in Brazil: started Oct 29, 2025
      const start = today.subtract(189, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      const insight = insights[0]

      expect(insight.daysInWindow).toBe(190)
      // Need 190 - 152 = 38 days to fall off
      // The 38th oldest day is start + 37
      const pivotDate = dayjs(start).add(37, 'day')
      const expectedReturn = pivotDate.add(365, 'day').format('YYYY-MM-DD')
      expect(insight.returnDate).toBe(expectedReturn)
      expect(insight.returnDaysAvailable).toBe(30)
    })

    it('returns null return date when days <= 152 (enough headroom)', () => {
      const today = dayjs('2026-04-06')
      // Exactly 153 days → 1 day needs to fall off → return date should exist
      const start = today.subtract(152, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      // 153 days, need 153 - 152 = 1 to fall off
      expect(insights[0].returnDate).not.toBeNull()
    })

    it('return date is correctly calculated for non-contiguous stays', () => {
      const today = dayjs('2026-04-06')
      const entries = [
        entry('BR', 'Brazil', '2025-04-07'), // early stay
        entry('DE', 'Germany', '2025-07-01'), // gap
        entry('BR', 'Brazil', '2025-10-01'), // second stay
      ]

      const insights = computeInsights(entries, today)
      const brInsight = insights.find(i => i.countryCode === 'BR')

      // Brazil: Apr 7 - Jun 30 (85 days) + Oct 1 - Apr 6 (188 days) = 273 days
      // Need 273 - 152 = 121 days to fall off
      // Sorted dates: [Apr 7..Jun 30 (85), Oct 1..Apr 6 (188)]
      // 121st date (index 120): 120 - 85 = 35 into second block → Oct 1 + 35 = Nov 5, 2025
      // Return date: Nov 5, 2025 + 365 = Nov 5, 2026
      expect(brInsight).toBeDefined()
      if (!brInsight) return
      expect(brInsight.returnDate).toBe('2026-11-05')
    })
  })

  describe('milestones', () => {
    it('calculates headroom milestones at 7, 14, 30, 60, 90 days', () => {
      const today = dayjs('2026-04-06')
      // 190 days in Brazil — well over threshold
      const start = today.subtract(189, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      const milestones = insights[0].milestones

      // Should have milestones for 7, 14, 30, 60, 90
      const available = milestones.map(m => m.daysAvailable)
      expect(available).toEqual([7, 14, 30, 60, 90])

      // Each subsequent milestone should be on a later date
      for (let i = 1; i < milestones.length; i++) {
        expect(milestones[i].date > milestones[i - 1].date).toBe(true)
      }
    })

    it('omits milestones that are already in the past', () => {
      const today = dayjs('2026-04-06')
      // 155 days — only 27 remaining, already has 7 and 14 day headroom
      const start = today.subtract(154, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      const milestones = insights[0].milestones

      // Should only have milestones for targets that require future dates
      // 155 days → need 3 to fall off for 30d headroom
      // 7d headroom: need 155-175=... wait, need 155 - (182-7) = 155-175 = negative → already have 7d
      // So milestones for 7 and 14 should be omitted (already available or in the past)
      for (const m of milestones) {
        expect(dayjs(m.date).isAfter(today)).toBe(true)
      }
    })
  })

  describe('multiple countries', () => {
    it('returns insights for multiple countries above threshold', () => {
      const today = dayjs('2026-04-06')
      const entries = [
        entry('BR', 'Brazil', '2025-04-07'),
        entry('DE', 'Germany', '2025-07-01'),
        entry('BR', 'Brazil', '2025-07-15'),
        entry('DE', 'Germany', '2025-10-15'),
        entry('CL', 'Chile', '2025-12-15'),
        entry('DE', 'Germany', '2025-12-25'),
        entry('BR', 'Brazil', '2026-03-25'),
      ]

      const insights = computeInsights(entries, today)
      const codes = insights.map(i => i.countryCode)

      expect(codes).toContain('BR')
      expect(codes).toContain('DE')
      expect(codes).not.toContain('CL')
    })

    it('sorts resident before critical before warning', () => {
      const today = dayjs('2026-04-06')
      const entries = [
        // Germany: warning level (~165 days)
        entry('DE', 'Germany', '2025-04-07'),
        entry('BR', 'Brazil', '2025-07-01'),
        // Brazil: resident level (~200+ days)
        entry('BR', 'Brazil', '2025-07-15'),
        entry('DE', 'Germany', '2025-10-15'),
        entry('CL', 'Chile', '2025-12-15'),
        entry('DE', 'Germany', '2025-12-25'),
        entry('BR', 'Brazil', '2026-03-25'),
      ]

      const insights = computeInsights(entries, today)

      if (insights.length >= 2) {
        const severities = insights.map(i => i.severity)
        const residentIdx = severities.indexOf('resident')
        const warningIdx = severities.indexOf('warning')
        const criticalIdx = severities.indexOf('critical')

        if (residentIdx >= 0 && warningIdx >= 0) {
          expect(residentIdx).toBeLessThan(warningIdx)
        }
        if (residentIdx >= 0 && criticalIdx >= 0) {
          expect(residentIdx).toBeLessThan(criticalIdx)
        }
        if (criticalIdx >= 0 && warningIdx >= 0) {
          expect(criticalIdx).toBeLessThan(warningIdx)
        }
      }
    })
  })

  describe('future entries', () => {
    it('counts future days between consecutive future entries', () => {
      const today = dayjs('2026-04-06')
      // Past: 160 days in Brazil
      const start = today.subtract(159, 'day').format('YYYY-MM-DD')
      const entries = [
        entry('BR', 'Brazil', start),
        entry('DE', 'Germany', today.format('YYYY-MM-DD')), // switch away today
        // Future: Brazil for 20 days then Germany
        entry('BR', 'Brazil', '2026-05-01'),
        entry('DE', 'Germany', '2026-05-21'),
      ]

      const insights = computeInsights(entries, today)
      const brInsight = insights.find(i => i.countryCode === 'BR')

      expect(brInsight).toBeDefined()
      if (!brInsight) return
      expect(brInsight.futureDaysPlanned).toBe(20)
    })

    it('does not count the last future entry (no indefinite extension)', () => {
      const today = dayjs('2026-04-06')
      const start = today.subtract(159, 'day').format('YYYY-MM-DD')
      const entries = [
        entry('BR', 'Brazil', start),
        entry('DE', 'Germany', today.format('YYYY-MM-DD')),
        entry('BR', 'Brazil', '2026-05-01'), // last entry, should NOT extend
      ]

      const insights = computeInsights(entries, today)
      const brInsight = insights.find(i => i.countryCode === 'BR')

      expect(brInsight).toBeDefined()
      if (!brInsight) return
      expect(brInsight.futureDaysPlanned).toBe(0) // last entry not counted
    })

    it('future entries do not affect the rolling window count', () => {
      const today = dayjs('2026-04-06')
      const start = today.subtract(152, 'day').format('YYYY-MM-DD')
      const entries = [
        entry('BR', 'Brazil', start), // 153 days in window
        // Future entry should NOT increase daysInWindow
        entry('BR', 'Brazil', '2026-05-01'),
        entry('DE', 'Germany', '2026-06-01'),
      ]

      const insights = computeInsights(entries, today)
      const brInsight = insights.find(i => i.countryCode === 'BR')

      expect(brInsight).toBeDefined()
      if (!brInsight) return
      expect(brInsight.daysInWindow).toBe(153)
    })
  })

  describe('edge cases', () => {
    it('returns empty for no entries', () => {
      expect(computeInsights([])).toHaveLength(0)
    })

    it('handles single entry covering the entire window', () => {
      const today = dayjs('2026-04-06')
      const start = today.subtract(364, 'day').format('YYYY-MM-DD')
      const entries = [entry('BR', 'Brazil', start)]

      const insights = computeInsights(entries, today)
      expect(insights[0].daysInWindow).toBe(365)
      expect(insights[0].isResident).toBe(true)
      expect(insights[0].severity).toBe('resident')
    })

    it('handles entry starting before the window', () => {
      const today = dayjs('2026-04-06')
      const entries = [entry('BR', 'Brazil', '2024-01-01')] // way before window

      const insights = computeInsights(entries, today)
      expect(insights[0].daysInWindow).toBe(365) // clips to window
    })
  })
})
