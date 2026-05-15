import { z } from 'zod'

const guestEntrySchema = z.object({
  id: z.string(),
  countryCode: z.string(),
  countryName: z.string(),
  city: z.string().nullable(),
  entryDate: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type GuestEntry = z.infer<typeof guestEntrySchema>

/**
 * Shared shape returned by addEntry and updateEntry. `replaced` carries the
 * previous entry that occupied the same date when one was bumped, so callers
 * can confirm or surface the swap. It's null when no replacement happened.
 */
interface EntryWriteResult {
  entry: GuestEntry
  replaced: GuestEntry | null
}

const STORAGE_KEY = 'borderlog_entries'

export function useGuestStorage() {
  function getEntries(): GuestEntry[] {
    if (import.meta.server) return []
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) return []
    let raw: unknown
    try {
      raw = JSON.parse(data)
    } catch (error: unknown) {
      console.warn('[guest-storage] localStorage contents are not valid JSON; ignoring', error)
      return []
    }
    const parsed = z.array(guestEntrySchema).safeParse(raw)
    if (!parsed.success) {
      console.warn('[guest-storage] stored entries failed schema validation; ignoring', parsed.error)
      return []
    }
    parsed.data.sort((a, b) => b.entryDate.localeCompare(a.entryDate))
    return parsed.data
  }

  function saveEntries(entries: GuestEntry[]) {
    if (import.meta.server) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  }

  function addEntry(entry: Omit<GuestEntry, 'id' | 'createdAt' | 'updatedAt'>): EntryWriteResult {
    const entries = getEntries()
    const now = new Date().toISOString()

    // Check for existing entry on same date
    const existingIndex = entries.findIndex(item => item.entryDate === entry.entryDate)

    const existingEntry = existingIndex >= 0 ? entries[existingIndex] : undefined
    const newEntry: GuestEntry = {
      ...entry,
      id: existingEntry ? existingEntry.id : crypto.randomUUID(),
      createdAt: existingEntry ? existingEntry.createdAt : now,
      updatedAt: now,
    }

    if (existingIndex >= 0) {
      entries[existingIndex] = newEntry
    } else {
      entries.push(newEntry)
    }

    // Sort by date descending
    entries.sort((a, b) => b.entryDate.localeCompare(a.entryDate))
    saveEntries(entries)

    return { entry: newEntry, replaced: existingEntry ?? null }
  }

  function updateEntry(id: string, data: Partial<GuestEntry>): EntryWriteResult | null {
    const entries = getEntries()
    const index = entries.findIndex(item => item.id === id)

    if (index === -1) return null

    const existing = entries[index]
    if (!existing) return null

    // If the update moves this entry onto a date held by a different entry,
    // displace that other entry — the dashboard treats (user, date) as unique.
    let replaced: GuestEntry | null = null
    if (data.entryDate && data.entryDate !== existing.entryDate) {
      const conflictIndex = entries.findIndex(
        item => item.entryDate === data.entryDate && item.id !== id,
      )
      if (conflictIndex >= 0) {
        replaced = entries[conflictIndex] ?? null
        entries.splice(conflictIndex, 1)
      }
    }

    // The splice above may have shifted our entry's index.
    const finalIndex = entries.findIndex(item => item.id === id)
    if (finalIndex === -1) return null

    const updated: GuestEntry = {
      ...existing,
      ...data,
      updatedAt: new Date().toISOString(),
    }
    entries[finalIndex] = updated

    // Sort by date descending
    entries.sort((a, b) => b.entryDate.localeCompare(a.entryDate))
    saveEntries(entries)

    return { entry: updated, replaced }
  }

  function deleteEntry(id: string): boolean {
    const entries = getEntries()
    const index = entries.findIndex(item => item.id === id)

    if (index === -1) return false

    entries.splice(index, 1)
    saveEntries(entries)

    return true
  }

  function clearAll() {
    if (import.meta.server) return
    localStorage.removeItem(STORAGE_KEY)
  }

  function hasEntries(): boolean {
    return getEntries().length > 0
  }

  return {
    getEntries,
    addEntry,
    updateEntry,
    deleteEntry,
    clearAll,
    hasEntries,
  }
}
