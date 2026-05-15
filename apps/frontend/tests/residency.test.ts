import { describe, it, expect } from 'vitest'
import dayjs from 'dayjs'
import { findRollingResidencies, type CountryResidency } from '../app/utils/residency'
import type { CheckpointEntry } from '../app/utils/checkpoint'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function entry(countryCode: string, countryName: string, entryDate: string): CheckpointEntry {
  return { countryCode, countryName, entryDate }
}

/** Create a single contiguous stay: country from `start` for `days` days, then switches to a dummy. */
function stay(countryCode: string, countryName: string, start: string, days: number): CheckpointEntry[] {
  const end = dayjs(start).add(days, 'day').format('YYYY-MM-DD')
  return [
    entry(countryCode, countryName, start),
    entry('XX', 'Other', end),
  ]
}

function residencyFor(results: CountryResidency[], cc: string): CountryResidency | undefined {
  return results.find(r => r.countryCode === cc)
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('findRollingResidencies', () => {
  // =========================================================================
  // Exact 365-day period (standard)
  // =========================================================================
  describe('standard 365-day period', () => {
    it('single country clearly resident (200 days)', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31') // 365 days
      const entries = stay('BR', 'Brazil', '2025-01-01', 200)

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(200)
    })

    it('single country not resident (150 days)', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      const entries = stay('BR', 'Brazil', '2025-01-01', 150)

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeUndefined()
    })

    it('one country resident, another not', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      // Brazil: Jan 1 – Jul 30 = 211 days, Germany: Jul 31 – Dec 31 = 154 days
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-07-31'),
      ]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'DE')).toBeUndefined()
    })

    it('neither country resident in a 365-day period', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      // Roughly split: BR 182d, DE 183d — only DE qualifies
      // Actually 50/50 split: BR Jan 1-Jul 1 = 182, DE Jul 2-Dec 31 = 183
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-07-02'),
      ]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeUndefined()
      expect(residencyFor(results, 'DE')).toBeDefined()
      expect(residencyFor(results, 'DE')!.maxDays).toBe(183)
    })

    it('entire year in one country', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      const entries = [entry('BR', 'Brazil', '2025-01-01')]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')!.maxDays).toBe(365)
    })
  })

  // =========================================================================
  // 183 day threshold boundary
  // =========================================================================
  describe('threshold boundary', () => {
    it('exactly 183 days → resident', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      const entries = stay('BR', 'Brazil', '2025-01-01', 183)

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(183)
    })

    it('exactly 182 days → NOT resident', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      const entries = stay('BR', 'Brazil', '2025-01-01', 182)

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeUndefined()
    })

    it('182 days contiguous + 1 day later in same window → resident', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      // Brazil: Jan 1 – Jul 1 (182 days), then Germany, then Brazil again Jul 10
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-07-02'),
        entry('BR', 'Brazil', '2025-07-10'),
        entry('DE', 'Germany', '2025-07-11'),
      ]
      // BR: Jan 1-Jul 1 (182d) + Jul 10 (1d) = 183d in a 365-day window
      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(183)
    })
  })

  // =========================================================================
  // Short periods (< 365 days) — period is its own window
  // =========================================================================
  describe('short periods (< 365 days)', () => {
    it('200-day period, country has 190 days → resident', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-07-19') // 200 days
      const entries = stay('DE', 'Germany', '2025-01-01', 190)

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'DE')).toBeDefined()
      expect(residencyFor(results, 'DE')!.maxDays).toBe(190)
    })

    it('183 day period, country fills entire period → resident', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-07-02') // 183 days
      const entries = [entry('BR', 'Brazil', '2025-01-01')]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(183)
    })

    it('183 day period, country has 182 days → NOT resident', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-07-02') // 183 days
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-07-02'), // last day is Germany
      ]
      // BR: Jan 1 – Jul 1 = 182 days
      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeUndefined()
    })

    it('100-day period → no residency possible', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-04-10') // 100 days
      const entries = [entry('BR', 'Brazil', '2025-01-01')]

      const results = findRollingResidencies(entries, from, to)

      expect(results).toHaveLength(0)
    })

    it('single day period → no residency', () => {
      const from = dayjs('2025-06-15')
      const to = dayjs('2025-06-15')
      const entries = [entry('BR', 'Brazil', '2025-06-15')]

      const results = findRollingResidencies(entries, from, to)

      expect(results).toHaveLength(0)
    })

    it('short period reports period itself as the window', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-07-19') // 200 days
      const entries = [entry('DE', 'Germany', '2025-01-01')]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'DE')!.windowFrom).toBe('2025-01-01')
      expect(residencyFor(results, 'DE')!.windowTo).toBe('2025-07-19')
    })
  })

  // =========================================================================
  // Long periods (> 365 days) — sliding window
  // =========================================================================
  describe('long periods (> 365 days)', () => {
    it('500 days, single country throughout → resident', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-05-15') // 500 days
      const entries = [entry('BR', 'Brazil', '2025-01-01')]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(365)
    })

    it('evenly alternating two countries — both reach 183+ in different windows', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-12-31') // 730 days
      // Alternating: 10 days BR, 10 days DE, repeat
      const entries: CheckpointEntry[] = []
      let d = dayjs('2025-01-01')
      let isBR = true
      while (d.isBefore(dayjs('2027-01-01'))) {
        entries.push(entry(isBR ? 'BR' : 'DE', isBR ? 'Brazil' : 'Germany', d.format('YYYY-MM-DD')))
        d = d.add(10, 'day')
        isBR = !isBR
      }

      const results = findRollingResidencies(entries, from, to)

      // Both get 185 in their best-aligned windows — valid dual residency
      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(185)
      expect(residencyFor(results, 'DE')).toBeDefined()
      expect(residencyFor(results, 'DE')!.maxDays).toBe(185)
      // Their peak windows should be offset by ~10 days
      expect(residencyFor(results, 'BR')!.windowFrom).not.toBe(residencyFor(results, 'DE')!.windowFrom)
    })

    it('three countries alternating — none reaches 183', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-12-31')
      // 10 days each: BR, DE, CL, repeat → ~33% each ≈ 122 days per window
      const entries: CheckpointEntry[] = []
      let d = dayjs('2025-01-01')
      const countries = [
        { code: 'BR', name: 'Brazil' },
        { code: 'DE', name: 'Germany' },
        { code: 'CL', name: 'Chile' },
      ]
      let idx = 0
      while (d.isBefore(dayjs('2027-01-01'))) {
        const c = countries[idx % 3]!
        entries.push(entry(c.code, c.name, d.format('YYYY-MM-DD')))
        d = d.add(10, 'day')
        idx++
      }

      const results = findRollingResidencies(entries, from, to)

      expect(results).toHaveLength(0)
    })

    it('concentrated stay triggers residency in a long period', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-06-30') // ~546 days
      // Germany: Jan 1 – Aug 31, 2025 (243 days), then Brazil rest
      const entries = [
        entry('DE', 'Germany', '2025-01-01'),
        entry('BR', 'Brazil', '2025-09-01'),
      ]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'DE')).toBeDefined()
      expect(residencyFor(results, 'DE')!.maxDays).toBe(243)
      // Brazil: Sep 1, 2025 – Jun 30, 2026 = 303 days, also resident
      expect(residencyFor(results, 'BR')).toBeDefined()
    })
  })

  // =========================================================================
  // Dual residency (different rolling windows)
  // =========================================================================
  describe('dual residency', () => {
    it('two countries each exceed 183 in different 365-day windows', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-06-30') // ~546 days
      // BR: Jan 1 – Jul 31, 2025 (212d), DE: Aug 1, 2025 – Jun 30, 2026 (334d)
      // In window Jan 1 – Dec 31, 2025: BR=212, DE=153 → BR resident
      // In window Jul 1, 2025 – Jun 30, 2026: BR=31 (Jul only), DE=334 → DE resident
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-08-01'),
      ]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'DE')).toBeDefined()
    })

    it('dual residency reports different window dates for each country', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-06-30')
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-08-01'),
      ]

      const results = findRollingResidencies(entries, from, to)
      const br = residencyFor(results, 'BR')!
      const de = residencyFor(results, 'DE')!

      // They should have different peak windows
      expect(br.windowFrom).not.toBe(de.windowFrom)
    })

    it('no dual residency when three countries spread evenly', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-06-30')
      // 15 days each: BR, DE, CL, repeat → ~33% each per window
      const entries: CheckpointEntry[] = []
      let d = dayjs('2025-01-01')
      const countries = [
        { code: 'BR', name: 'Brazil' },
        { code: 'DE', name: 'Germany' },
        { code: 'CL', name: 'Chile' },
      ]
      let idx = 0
      while (d.isBefore(dayjs('2026-07-01'))) {
        const c = countries[idx % 3]!
        entries.push(entry(c.code, c.name, d.format('YYYY-MM-DD')))
        d = d.add(15, 'day')
        idx++
      }

      const results = findRollingResidencies(entries, from, to)

      // ~122 days per country per window — well below 183
      expect(results).toHaveLength(0)
    })
  })

  // =========================================================================
  // Non-contiguous stays
  // =========================================================================
  describe('non-contiguous stays', () => {
    it('two separate stays that together exceed 183 in one window', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      // BR: Jan 1 – Apr 30 (120d) + BR: Aug 1 – Oct 9 (70d) = 190d
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-05-01'),
        entry('BR', 'Brazil', '2025-08-01'),
        entry('DE', 'Germany', '2025-10-10'),
      ]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(190)
    })

    it('three separate stays that together just miss the threshold', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      // BR: Jan 1-Mar 1 (60d) + Jun 1-Jul 31 (61d) + Oct 1-Nov 30 (61d) = 182d
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-03-02'),
        entry('BR', 'Brazil', '2025-06-01'),
        entry('DE', 'Germany', '2025-08-01'),
        entry('BR', 'Brazil', '2025-10-01'),
        entry('DE', 'Germany', '2025-12-01'),
      ]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeUndefined()
    })

    it('many short visits accumulate to residency', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      // BR: 20 days per month for 10 months = 200 days, DE: 10 days per month
      const entries: CheckpointEntry[] = []
      for (let m = 0; m < 10; m++) {
        const monthStart = dayjs('2025-01-01').add(m, 'month')
        entries.push(entry('BR', 'Brazil', monthStart.format('YYYY-MM-DD')))
        entries.push(entry('DE', 'Germany', monthStart.add(20, 'day').format('YYYY-MM-DD')))
      }
      // Last 2 months: all DE
      entries.push(entry('DE', 'Germany', '2025-11-01'))

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
    })
  })

  // =========================================================================
  // Window position tracking
  // =========================================================================
  describe('window position', () => {
    it('peak window at the start of a long period', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-12-31') // 730 days
      // All in BR for first year, then all DE
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2026-01-01'),
      ]

      const results = findRollingResidencies(entries, from, to)
      const br = residencyFor(results, 'BR')!

      // BR's peak window should start at day 0 (Jan 1, 2025)
      expect(br.windowFrom).toBe('2025-01-01')
    })

    it('peak window at the end of a long period', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-12-31')
      const entries = [
        entry('DE', 'Germany', '2025-01-01'),
        entry('BR', 'Brazil', '2026-01-01'),
      ]

      const results = findRollingResidencies(entries, from, to)
      const br = residencyFor(results, 'BR')!

      // BR's peak window should end at Dec 31, 2026
      expect(br.windowTo).toBe('2026-12-31')
    })

    it('peak window in the middle of a long period', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2027-06-30') // ~912 days
      // DE for first 6 months, BR for next year, DE again
      const entries = [
        entry('DE', 'Germany', '2025-01-01'),
        entry('BR', 'Brazil', '2025-07-01'),
        entry('DE', 'Germany', '2026-07-01'),
      ]

      const results = findRollingResidencies(entries, from, to)
      const br = residencyFor(results, 'BR')!

      // BR has exactly 365 days (Jul 1, 2025 – Jun 30, 2026)
      // Peak window should encompass this stretch
      expect(br.maxDays).toBe(365)
      expect(dayjs(br.windowFrom).isBefore(dayjs('2025-07-02'))).toBe(true)
    })

    it('window dates are always exactly windowSize days apart', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2026-06-30')
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-09-01'),
      ]

      const results = findRollingResidencies(entries, from, to)

      for (const r of results) {
        const windowDays = dayjs(r.windowTo).diff(dayjs(r.windowFrom), 'day') + 1
        const expectedSize = Math.min(365, to.diff(from, 'day') + 1)
        expect(windowDays).toBe(expectedSize)
      }
    })
  })

  // =========================================================================
  // Entries before period
  // =========================================================================
  describe('entries before period', () => {
    it('entry before period extends into and covers period start', () => {
      const from = dayjs('2025-06-01')
      const to = dayjs('2025-12-31') // 214 days
      // Entry from Jan 1 extends through entire period
      const entries = [entry('BR', 'Brazil', '2025-01-01')]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(214)
    })

    it('entry before period with a mid-period switch', () => {
      const from = dayjs('2025-06-01')
      const to = dayjs('2025-12-31')
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-09-01'),
      ]

      const results = findRollingResidencies(entries, from, to)

      // BR: Jun 1 – Aug 31 = 92 days, DE: Sep 1 – Dec 31 = 122 days
      // Neither reaches 183 in this short period
      expect(results).toHaveLength(0)
    })
  })

  // =========================================================================
  // Edge cases
  // =========================================================================
  describe('edge cases', () => {
    it('returns empty for no entries', () => {
      const results = findRollingResidencies(
        [],
        dayjs('2025-01-01'),
        dayjs('2025-12-31'),
      )
      expect(results).toHaveLength(0)
    })

    it('single entry on a single day within a long period', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      // Entry on Jun 15, extends to Dec 31 = 200 days
      const entries = [entry('BR', 'Brazil', '2025-06-15')]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(200)
    })

    it('handles entries out of order', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      const entries = [
        entry('DE', 'Germany', '2025-07-01'),
        entry('BR', 'Brazil', '2025-01-01'), // out of order
      ]

      const results = findRollingResidencies(entries, from, to)

      // BR: Jan 1 – Jun 30 = 181d, DE: Jul 1 – Dec 31 = 184d
      expect(residencyFor(results, 'BR')).toBeUndefined()
      expect(residencyFor(results, 'DE')).toBeDefined()
    })

    it('three countries, only one triggers residency', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      // BR: 200d, DE: 100d, CL: 65d
      const entries = [
        entry('BR', 'Brazil', '2025-01-01'),
        entry('DE', 'Germany', '2025-07-20'),
        entry('CL', 'Chile', '2025-10-28'),
      ]

      const results = findRollingResidencies(entries, from, to)

      expect(results).toHaveLength(1)
      expect(results[0].countryCode).toBe('BR')
    })

    it('handles very long period (3 years)', () => {
      const from = dayjs('2024-01-01')
      const to = dayjs('2026-12-31') // ~1096 days
      // All in Brazil
      const entries = [entry('BR', 'Brazil', '2024-01-01')]

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'BR')).toBeDefined()
      expect(residencyFor(results, 'BR')!.maxDays).toBe(365)
    })

    it('no days assigned (entries all outside period)', () => {
      const from = dayjs('2025-06-01')
      const to = dayjs('2025-12-31')
      // Both entries end before period starts
      const entries = [
        entry('BR', 'Brazil', '2024-01-01'),
        entry('DE', 'Germany', '2024-06-01'),
        entry('CL', 'Chile', '2025-01-01'),
        entry('XX', 'Other', '2025-05-01'),
      ]
      // Last entry before period (XX from May 1) extends into period
      // XX covers Jun 1 – Dec 31 = 214 days

      const results = findRollingResidencies(entries, from, to)

      expect(residencyFor(results, 'XX')).toBeDefined()
    })
  })

  // =========================================================================
  // Real-world user scenario
  // =========================================================================
  describe('user scenario: digital nomad between Brazil, Germany, Chile', () => {
    const nomadEntries = [
      entry('BR', 'Brazil', '2025-03-24'),
      entry('DE', 'Germany', '2025-07-01'),
      entry('BR', 'Brazil', '2025-09-15'),
      entry('DE', 'Germany', '2025-11-01'),
      entry('CL', 'Chile', '2025-12-15'),
      entry('DE', 'Germany', '2025-12-25'),
      entry('BR', 'Brazil', '2026-03-09'),
      entry('DE', 'Germany', '2026-05-13'),
      entry('BR', 'Brazil', '2026-07-15'),
    ]

    it('full period shows residency results', () => {
      const from = dayjs('2025-03-24')
      const to = dayjs('2026-07-29')

      const results = findRollingResidencies(nomadEntries, from, to)

      // At least one country should be resident across this long period
      expect(results.length).toBeGreaterThan(0)
    })

    it('Chile never reaches residency (only 10 days)', () => {
      const from = dayjs('2025-03-24')
      const to = dayjs('2026-07-29')

      const results = findRollingResidencies(nomadEntries, from, to)

      expect(residencyFor(results, 'CL')).toBeUndefined()
    })

    it('shorter period still detects residency', () => {
      // Select a ~358-day window where Germany has 191 days
      const from = dayjs('2025-07-01')
      const to = dayjs('2026-06-23')

      const results = findRollingResidencies(nomadEntries, from, to)

      // Germany should be resident in this shorter window
      const de = residencyFor(results, 'DE')
      expect(de).toBeDefined()
      if (!de) return
      expect(de.maxDays).toBeGreaterThanOrEqual(183)
    })
  })
})
