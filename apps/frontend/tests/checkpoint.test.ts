import { describe, it, expect } from 'vitest'
import dayjs from 'dayjs'
import { calculateCheckpointSpans, type CheckpointEntry } from '../app/utils/checkpoint'

function entry(countryCode: string, countryName: string, entryDate: string): CheckpointEntry {
  return { countryCode, countryName, entryDate }
}

describe('calculateCheckpointSpans', () => {
  describe('basic spanning', () => {
    it('single entry covers the entire period', () => {
      const spans = calculateCheckpointSpans(
        [entry('BR', 'Brazil', '2025-01-01')],
        dayjs('2025-01-01'),
        dayjs('2025-01-10'),
      )

      expect(spans).toHaveLength(1)
      expect(spans[0].entry.countryCode).toBe('BR')
      expect(spans[0].days).toBe(10)
    })

    it('two entries split the period', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2025-01-01'),
          entry('DE', 'Germany', '2025-01-06'),
        ],
        dayjs('2025-01-01'),
        dayjs('2025-01-10'),
      )

      expect(spans).toHaveLength(2)
      expect(spans[0].entry.countryCode).toBe('BR')
      expect(spans[0].days).toBe(5) // Jan 1-5
      expect(spans[1].entry.countryCode).toBe('DE')
      expect(spans[1].days).toBe(5) // Jan 6-10
    })

    it('three entries divide the period correctly', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2025-01-01'),
          entry('DE', 'Germany', '2025-01-11'),
          entry('CL', 'Chile', '2025-01-21'),
        ],
        dayjs('2025-01-01'),
        dayjs('2025-01-31'),
      )

      expect(spans).toHaveLength(3)
      expect(spans[0].days).toBe(10) // Jan 1-10
      expect(spans[1].days).toBe(10) // Jan 11-20
      expect(spans[2].days).toBe(11) // Jan 21-31
    })

    it('last entry extends to end of period', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2025-01-01'),
          entry('DE', 'Germany', '2025-06-01'),
        ],
        dayjs('2025-01-01'),
        dayjs('2025-12-31'),
      )

      expect(spans[1].entry.countryCode).toBe('DE')
      expect(spans[1].days).toBe(214) // Jun 1 – Dec 31
    })
  })

  describe('clipping to period boundaries', () => {
    it('clips entry starting before the period', () => {
      const spans = calculateCheckpointSpans(
        [entry('BR', 'Brazil', '2024-06-01')],
        dayjs('2025-01-01'),
        dayjs('2025-01-31'),
      )

      expect(spans).toHaveLength(1)
      expect(spans[0].days).toBe(31) // clips to Jan 1-31
      expect(spans[0].start.format('YYYY-MM-DD')).toBe('2025-01-01')
    })

    it('clips first entry to period start when next entry is within period', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2024-12-01'),
          entry('DE', 'Germany', '2025-01-15'),
        ],
        dayjs('2025-01-01'),
        dayjs('2025-01-31'),
      )

      expect(spans).toHaveLength(2)
      expect(spans[0].entry.countryCode).toBe('BR')
      expect(spans[0].days).toBe(14) // Jan 1-14 (clipped start)
      expect(spans[1].entry.countryCode).toBe('DE')
      expect(spans[1].days).toBe(17) // Jan 15-31
    })

    it('skips entries entirely after the period', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2025-01-01'),
          entry('DE', 'Germany', '2025-06-01'), // after period
        ],
        dayjs('2025-01-01'),
        dayjs('2025-03-31'),
      )

      expect(spans).toHaveLength(1)
      expect(spans[0].entry.countryCode).toBe('BR')
      expect(spans[0].days).toBe(90) // Jan 1 – Mar 31
    })

    it('skips entries entirely before the period with no coverage', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2024-01-01'),
          entry('DE', 'Germany', '2024-06-01'),
        ],
        dayjs('2025-01-01'),
        dayjs('2025-12-31'),
      )

      // Germany entry extends from 2024-06-01 into 2025, covers the whole period
      expect(spans).toHaveLength(1)
      expect(spans[0].entry.countryCode).toBe('DE')
      expect(spans[0].days).toBe(365)
    })
  })

  describe('entry ordering', () => {
    it('handles entries provided out of chronological order', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('DE', 'Germany', '2025-01-11'),
          entry('BR', 'Brazil', '2025-01-01'),
          entry('CL', 'Chile', '2025-01-21'),
        ],
        dayjs('2025-01-01'),
        dayjs('2025-01-31'),
      )

      expect(spans[0].entry.countryCode).toBe('BR')
      expect(spans[1].entry.countryCode).toBe('DE')
      expect(spans[2].entry.countryCode).toBe('CL')
    })
  })

  describe('same country returns', () => {
    it('produces separate spans for non-contiguous stays in the same country', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2025-01-01'),
          entry('DE', 'Germany', '2025-01-11'),
          entry('BR', 'Brazil', '2025-01-21'),
        ],
        dayjs('2025-01-01'),
        dayjs('2025-01-31'),
      )

      expect(spans).toHaveLength(3)
      expect(spans[0].entry.countryCode).toBe('BR')
      expect(spans[0].days).toBe(10) // Jan 1-10
      expect(spans[1].entry.countryCode).toBe('DE')
      expect(spans[1].days).toBe(10) // Jan 11-20
      expect(spans[2].entry.countryCode).toBe('BR')
      expect(spans[2].days).toBe(11) // Jan 21-31
    })
  })

  describe('edge cases', () => {
    it('returns empty array for no entries', () => {
      const spans = calculateCheckpointSpans(
        [],
        dayjs('2025-01-01'),
        dayjs('2025-12-31'),
      )
      expect(spans).toHaveLength(0)
    })

    it('handles single day period', () => {
      const spans = calculateCheckpointSpans(
        [entry('BR', 'Brazil', '2025-01-01')],
        dayjs('2025-01-01'),
        dayjs('2025-01-01'),
      )

      expect(spans).toHaveLength(1)
      expect(spans[0].days).toBe(1)
    })

    it('handles consecutive-day entries (1 day spans)', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2025-01-01'),
          entry('DE', 'Germany', '2025-01-02'),
          entry('CL', 'Chile', '2025-01-03'),
        ],
        dayjs('2025-01-01'),
        dayjs('2025-01-03'),
      )

      expect(spans).toHaveLength(3)
      expect(spans[0].days).toBe(1)
      expect(spans[1].days).toBe(1)
      expect(spans[2].days).toBe(1)
    })

    it('skips zero-day spans when two entries are on the same date', () => {
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2025-01-01'),
          entry('DE', 'Germany', '2025-01-01'),
        ],
        dayjs('2025-01-01'),
        dayjs('2025-01-10'),
      )

      // Both entries on same day — alphabetical sort by date means identical positions
      // First entry gets 0 days (day before next = Dec 31 < Jan 1), so skipped
      // Second entry covers Jan 1-10
      expect(spans).toHaveLength(1)
    })

    it('total span days equal the period length', () => {
      const from = dayjs('2025-01-01')
      const to = dayjs('2025-12-31')
      const spans = calculateCheckpointSpans(
        [
          entry('BR', 'Brazil', '2025-01-01'),
          entry('DE', 'Germany', '2025-04-01'),
          entry('CL', 'Chile', '2025-08-01'),
        ],
        from,
        to,
      )

      const totalDays = spans.reduce((sum, s) => sum + s.days, 0)
      expect(totalDays).toBe(365)
    })
  })
})
