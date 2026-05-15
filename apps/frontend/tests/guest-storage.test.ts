import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useGuestStorage } from '../app/composables/useGuestStorage'

const STORAGE_KEY = 'borderlog_entries'

function installLocalStorage() {
  const store = new Map<string, string>()
  const stub = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
    get length() {
      return store.size
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
  }
  vi.stubGlobal('localStorage', stub)
  return store
}

describe('useGuestStorage', () => {
  let store: Map<string, string>

  beforeEach(() => {
    store = installLocalStorage()
    // Suppress the warn output from the parse-failure test cases.
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('returns an empty list when nothing is stored', () => {
    const storage = useGuestStorage()
    expect(storage.getEntries()).toEqual([])
  })

  it('round-trips a single added entry', () => {
    const storage = useGuestStorage()
    const result = storage.addEntry({
      countryCode: 'PT',
      countryName: 'Portugal',
      city: 'Lisbon',
      entryDate: '2026-04-01',
    })

    expect(result.replaced).toBeNull()
    expect(result.entry.countryCode).toBe('PT')
    expect(storage.getEntries()).toHaveLength(1)
  })

  it('addEntry on a date that already has one returns the previous entry under `replaced`', () => {
    const storage = useGuestStorage()

    const first = storage.addEntry({
      countryCode: 'PT',
      countryName: 'Portugal',
      city: 'Lisbon',
      entryDate: '2026-04-01',
    })

    const second = storage.addEntry({
      countryCode: 'DE',
      countryName: 'Germany',
      city: 'Berlin',
      entryDate: '2026-04-01',
    })

    expect(second.replaced).not.toBeNull()
    expect(second.replaced?.countryCode).toBe('PT')
    // The new entry wins.
    expect(second.entry.countryCode).toBe('DE')
    // The id is reused so external references survive the swap.
    expect(second.entry.id).toBe(first.entry.id)
    expect(second.entry.createdAt).toBe(first.entry.createdAt)
    // Storage holds exactly one entry on that date.
    expect(storage.getEntries()).toHaveLength(1)
  })

  it('addEntry on a different date does not flag a replacement', () => {
    const storage = useGuestStorage()
    storage.addEntry({
      countryCode: 'PT',
      countryName: 'Portugal',
      city: null,
      entryDate: '2026-04-01',
    })

    const result = storage.addEntry({
      countryCode: 'DE',
      countryName: 'Germany',
      city: null,
      entryDate: '2026-04-02',
    })

    expect(result.replaced).toBeNull()
    expect(storage.getEntries()).toHaveLength(2)
  })

  it('returns entries sorted by date descending', () => {
    const storage = useGuestStorage()
    storage.addEntry({ countryCode: 'A', countryName: 'A', city: null, entryDate: '2026-01-01' })
    storage.addEntry({ countryCode: 'B', countryName: 'B', city: null, entryDate: '2026-03-01' })
    storage.addEntry({ countryCode: 'C', countryName: 'C', city: null, entryDate: '2026-02-01' })

    const dates = storage.getEntries().map(entry => entry.entryDate)
    expect(dates).toEqual(['2026-03-01', '2026-02-01', '2026-01-01'])
  })

  it('returns [] when localStorage holds invalid JSON instead of throwing', () => {
    store.set(STORAGE_KEY, '{not valid json')
    const storage = useGuestStorage()
    expect(storage.getEntries()).toEqual([])
  })

  it('returns [] when stored data fails the schema instead of returning bogus rows', () => {
    store.set(STORAGE_KEY, JSON.stringify([{ countryCode: 'PT' /* missing fields */ }]))
    const storage = useGuestStorage()
    expect(storage.getEntries()).toEqual([])
  })

  it('updateEntry mutates the matching entry and returns it under `entry`', () => {
    const storage = useGuestStorage()
    const { entry } = storage.addEntry({
      countryCode: 'PT',
      countryName: 'Portugal',
      city: 'Lisbon',
      entryDate: '2026-04-01',
    })

    const updated = storage.updateEntry(entry.id, { city: 'Porto' })
    expect(updated?.entry.city).toBe('Porto')
    expect(updated?.replaced).toBeNull()
    expect(storage.getEntries()[0]?.city).toBe('Porto')
  })

  it('updateEntry returns null when no entry has the id', () => {
    const storage = useGuestStorage()
    expect(storage.updateEntry('does-not-exist', { city: 'X' })).toBeNull()
  })

  it('updateEntry moving onto a date held by another entry displaces it', () => {
    const storage = useGuestStorage()
    const first = storage.addEntry({
      countryCode: 'PT',
      countryName: 'Portugal',
      city: 'Lisbon',
      entryDate: '2026-04-01',
    })
    const second = storage.addEntry({
      countryCode: 'DE',
      countryName: 'Germany',
      city: 'Berlin',
      entryDate: '2026-04-05',
    })

    // Move Germany onto Portugal's date — Portugal should be removed.
    const updated = storage.updateEntry(second.entry.id, { entryDate: '2026-04-01' })

    expect(updated).not.toBeNull()
    expect(updated?.entry.id).toBe(second.entry.id)
    expect(updated?.entry.entryDate).toBe('2026-04-01')
    expect(updated?.replaced?.id).toBe(first.entry.id)
    expect(storage.getEntries()).toHaveLength(1)
    expect(storage.getEntries()[0]?.countryCode).toBe('DE')
  })

  it('updateEntry to its own date does not flag a replacement', () => {
    const storage = useGuestStorage()
    const { entry } = storage.addEntry({
      countryCode: 'PT',
      countryName: 'Portugal',
      city: null,
      entryDate: '2026-04-01',
    })

    const updated = storage.updateEntry(entry.id, { entryDate: '2026-04-01', city: 'Porto' })
    expect(updated?.replaced).toBeNull()
    expect(updated?.entry.city).toBe('Porto')
  })

  it('updateEntry without changing date never flags a replacement', () => {
    const storage = useGuestStorage()
    storage.addEntry({
      countryCode: 'PT',
      countryName: 'Portugal',
      city: null,
      entryDate: '2026-04-01',
    })
    const second = storage.addEntry({
      countryCode: 'DE',
      countryName: 'Germany',
      city: null,
      entryDate: '2026-04-05',
    })

    const updated = storage.updateEntry(second.entry.id, { city: 'Berlin' })
    expect(updated?.replaced).toBeNull()
    expect(storage.getEntries()).toHaveLength(2)
  })

  it('deleteEntry removes the entry and returns true', () => {
    const storage = useGuestStorage()
    const { entry } = storage.addEntry({
      countryCode: 'PT',
      countryName: 'Portugal',
      city: null,
      entryDate: '2026-04-01',
    })

    expect(storage.deleteEntry(entry.id)).toBe(true)
    expect(storage.getEntries()).toEqual([])
  })

  it('deleteEntry returns false when the id is unknown', () => {
    const storage = useGuestStorage()
    expect(storage.deleteEntry('does-not-exist')).toBe(false)
  })

  it('clearAll wipes the stored data', () => {
    const storage = useGuestStorage()
    storage.addEntry({
      countryCode: 'PT',
      countryName: 'Portugal',
      city: null,
      entryDate: '2026-04-01',
    })

    storage.clearAll()
    expect(storage.hasEntries()).toBe(false)
    expect(storage.getEntries()).toEqual([])
  })
})
