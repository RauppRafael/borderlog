import dayjs from 'dayjs'
import type { DateValue } from 'reka-ui'

/**
 * Format a date string for display (e.g. "Apr 7, 2026")
 */
export function formatDate(date: string): string {
  return dayjs(date).format('MMM D, YYYY')
}

/**
 * Type guard for DateValue objects from @internationalized/date (re-exported by reka-ui).
 */
export function isDateValue(value: unknown): value is DateValue {
  return value != null && typeof value === 'object' && 'year' in value && 'month' in value && 'day' in value
}

/**
 * Convert a DateValue to a YYYY-MM-DD string.
 */
export function dateValueToString(date: DateValue): string {
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`
}
