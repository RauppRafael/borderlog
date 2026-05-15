import type { Data } from '@api-starter-kit/backend/data'
import type { GuestEntry } from './useGuestStorage'

export type Entry = Data.LocationEntry | GuestEntry

export interface CreateEntryData {
  countryCode: string
  countryName: string
  city?: string | null
  entryDate: string
}

/**
 * Returned by createEntry / updateEntry. `replaced` carries the previous
 * entry that lived on the same date when one was displaced. In guest mode
 * the storage reports it; in auth mode the form determines it ahead of the
 * request via a pre-check, so callers should not rely on this field for
 * authenticated writes.
 */
export interface EntryWriteResult {
  entry: Entry
  replaced: Entry | null
}

export function useEntries() {
  const api = useApi()
  const { isGuest } = useAuth()
  const guestStorage = useGuestStorage()

  const entries = useState<Entry[]>('entries', () => [])
  const loading = useState('entriesLoading', () => false)
  const hasFetchedEntries = useState('entriesHasFetched', () => false)

  async function fetchEntries() {
    loading.value = true

    try {
      if (isGuest.value) {
        entries.value = guestStorage.getEntries()
      } else {
        const result = (await api.request('entries.location_entries.index', {})).data
        entries.value = result.entries
      }
      hasFetchedEntries.value = true
    } finally {
      loading.value = false
    }
  }

  async function createEntry(data: CreateEntryData): Promise<EntryWriteResult> {
    if (isGuest.value) {
      const { entry, replaced } = guestStorage.addEntry({
        countryCode: data.countryCode,
        countryName: data.countryName,
        city: data.city ?? null,
        entryDate: data.entryDate,
      })
      await fetchEntries()
      return { entry, replaced }
    } else {
      const result = (await api.request('entries.location_entries.store', {
        body: {
          countryCode: data.countryCode,
          countryName: data.countryName,
          city: data.city ?? undefined,
          entryDate: data.entryDate,
        },
      })).data
      await fetchEntries()
      return { entry: result.entry, replaced: null }
    }
  }

  async function updateEntry(id: number | string, data: Partial<CreateEntryData>): Promise<EntryWriteResult | null> {
    if (isGuest.value) {
      const result = guestStorage.updateEntry(String(id), data)
      await fetchEntries()
      return result
    } else {
      const result = (await api.request('entries.location_entries.update', {
        params: { id },
        body: {
          countryCode: data.countryCode,
          countryName: data.countryName,
          city: data.city,
          entryDate: data.entryDate,
        },
      })).data
      await fetchEntries()
      return { entry: result.entry, replaced: null }
    }
  }

  async function deleteEntry(id: number | string): Promise<boolean> {
    if (isGuest.value) {
      const result = guestStorage.deleteEntry(String(id))
      await fetchEntries()
      return result
    } else {
      await api.request('entries.location_entries.destroy', {
        params: { id },
      })
      await fetchEntries()
      return true
    }
  }

  async function importGuestEntries(): Promise<number> {
    if (isGuest.value) return 0

    const guestEntries = guestStorage.getEntries()
    if (guestEntries.length === 0) return 0

    let imported: number
    try {
      const result = (await api.request('entries.location_entries.bulk_import', {
        body: {
          entries: guestEntries.map(entry => ({
            countryCode: entry.countryCode,
            countryName: entry.countryName,
            city: entry.city,
            entryDate: entry.entryDate,
          })),
        },
      })).data
      imported = result.imported
    } catch (error) {
      // Don't clear guest storage if the import failed — entries would be lost
      throw new Error('Failed to import guest entries', { cause: error })
    }

    guestStorage.clearAll()
    await fetchEntries()

    return imported
  }

  return {
    entries,
    loading,
    hasFetchedEntries,
    fetchEntries,
    createEntry,
    updateEntry,
    deleteEntry,
    importGuestEntries,
  }
}
