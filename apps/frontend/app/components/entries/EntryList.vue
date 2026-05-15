<script setup lang="ts">
import dayjs from 'dayjs'
import { CalendarDate, parseDate } from '@internationalized/date'
import type { DateValue } from 'reka-ui'
import type { Entry } from '~/composables/useEntries'
import type { Country } from '~/data/countries'

const { locale } = useI18n()
const { getCountryByCode, getName, getFlagIcon } = useCountries()

const mockEntries = [
  { countryCode: 'PT', city: 'Lisbon', entryDate: '2026-03-15' },
  { countryCode: 'DE', city: 'Berlin', entryDate: '2026-02-22' },
  { countryCode: 'ES', city: 'Barcelona', entryDate: '2026-01-10' },
  { countryCode: 'TH', city: 'Bangkok', entryDate: '2025-12-05' },
  { countryCode: 'JP', city: 'Tokyo', entryDate: '2025-11-18' },
]

function formatMockDate(date: string): string {
  return dayjs(date).locale(locale.value.toLowerCase()).format('ddd, MMM D, YYYY')
}

const props = defineProps<{
  limit?: number
  showViewAll?: boolean
  dimFilter?: (entry: Entry) => boolean
}>()

const { t } = useI18n()
const toast = useToast()
const { entries, loading, hasFetchedEntries, fetchEntries, updateEntry, deleteEntry } = useEntries()

const expanded = ref(false)

const displayedEntries = computed(() => {
  if (props.limit && !expanded.value) {
    return entries.value.slice(0, props.limit)
  }
  return entries.value
})

const hasMore = computed(() => {
  return props.limit && entries.value.length > props.limit
})

// Edit modal state
const editModalOpen = ref(false)
const editingEntry = ref<Entry | null>(null)
const editCountry = ref<Country | null>(null)
const editCity = ref<string | null>(null)
const editDate = shallowRef<DateValue>(new CalendarDate(2026, 1, 1))
const editLoading = ref(false)

// Delete confirmation state
const deleteModalOpen = ref(false)
const deletingEntry = ref<Entry | null>(null)
const deleteLoading = ref(false)

// Replace-on-date-conflict modal state (shared between edit and any other
// flow that ends up moving an entry onto an already-occupied date).
const conflictEntry = ref<Entry | null>(null)
const showReplaceModal = ref(false)

function openEditModal(entry: Entry) {
  editingEntry.value = entry
  editCountry.value = getCountryByCode(entry.countryCode)
  editCity.value = entry.city
  // entryDate is always YYYY-MM-DD (flat calendar date).
  editDate.value = parseDate(entry.entryDate)
  editModalOpen.value = true
}

function pendingPayload() {
  if (!editingEntry.value || !editCountry.value) return null
  return {
    id: editingEntry.value.id,
    countryCode: editCountry.value.code,
    countryName: editCountry.value.name,
    city: editCity.value,
    entryDate: `${editDate.value.year}-${String(editDate.value.month).padStart(2, '0')}-${String(editDate.value.day).padStart(2, '0')}`,
  }
}

async function handleEdit() {
  const payload = pendingPayload()
  if (!payload) return

  // If we're moving the entry onto a date held by a different entry, prompt
  // the user to confirm the swap before sending the request.
  const existing = entries.value.find(
    entry => entry.entryDate === payload.entryDate && String(entry.id) !== String(payload.id),
  ) ?? null

  if (existing) {
    conflictEntry.value = existing
    showReplaceModal.value = true
    return
  }

  await performEdit(false)
}

async function performEdit(wasReplace: boolean) {
  const payload = pendingPayload()
  if (!payload) return

  editLoading.value = true
  try {
    await updateEntry(payload.id, {
      countryCode: payload.countryCode,
      countryName: payload.countryName,
      city: payload.city,
      entryDate: payload.entryDate,
    })

    if (wasReplace && conflictEntry.value) {
      toast.add({
        title: t('entries.toasts.entryReplaced', { date: conflictEntry.value.entryDate }),
        icon: 'i-lucide-history',
      })
    } else {
      toast.add({
        title: t('entries.toasts.entryUpdated'),
        icon: 'i-lucide-check',
      })
    }

    editModalOpen.value = false
    editingEntry.value = null
    conflictEntry.value = null
  } finally {
    editLoading.value = false
  }
}

function onConfirmReplace() {
  showReplaceModal.value = false
  void performEdit(true)
}

function onCancelReplace() {
  showReplaceModal.value = false
  conflictEntry.value = null
}

function openDeleteModal(entry: Entry) {
  deletingEntry.value = entry
  deleteModalOpen.value = true
}

async function handleDelete() {
  if (!deletingEntry.value) return

  deleteLoading.value = true
  try {
    await deleteEntry(deletingEntry.value.id)
    deleteModalOpen.value = false
    deletingEntry.value = null
  } finally {
    deleteLoading.value = false
  }
}

onMounted(() => {
  fetchEntries()
})
</script>

<template>
  <div>
    <!-- Loading state -->
    <div
      v-if="loading || !hasFetchedEntries"
      class="space-y-2"
    >
      <div
        v-for="i in 5"
        :key="i"
        class="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg border border-default bg-elevated"
      >
        <USkeleton class="size-6 sm:size-8 rounded-full shrink-0" />
        <div class="flex-1 flex flex-col">
          <div class="h-5 sm:h-6 flex items-center">
            <USkeleton class="h-3.5 sm:h-4 w-24" />
          </div>
          <div class="h-4 sm:h-5 flex items-center">
            <USkeleton class="h-3 sm:h-3.5 w-44" />
          </div>
        </div>
      </div>
    </div>

    <!-- Empty state — blurred mock data with overlay CTA -->
    <div
      v-else-if="entries.length === 0"
      class="relative"
    >
      <div
        class="space-y-2 blur-sm opacity-70 pointer-events-none select-none"
        aria-hidden="true"
      >
        <div
          v-for="mock in mockEntries"
          :key="mock.entryDate"
          class="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg border border-default bg-elevated"
        >
          <UIcon
            :name="getFlagIcon(mock.countryCode)"
            class="size-6 sm:size-8 shrink-0"
          />
          <div class="flex-1 min-w-0">
            <div class="font-medium text-sm sm:text-base truncate">
              {{ getName(mock.countryCode) }}
            </div>
            <div class="text-xs sm:text-sm text-muted truncate">
              {{ mock.city }} · {{ formatMockDate(mock.entryDate) }}
            </div>
          </div>
        </div>
      </div>

      <div class="absolute inset-0 flex items-center justify-center px-4">
        <div class="text-center">
          <UIcon
            name="i-lucide-map"
            class="size-10 mx-auto mb-2 text-primary"
          />
          <p class="font-semibold">
            {{ $t('entries.noEntries') }}
          </p>
          <p class="text-sm text-muted">
            {{ $t('entries.historyAppearsHere') }}
          </p>
        </div>
      </div>
    </div>

    <!-- Entry list -->
    <div
      v-else
      class="space-y-2"
    >
      <div
        v-for="entry in displayedEntries"
        :key="entry.id"
        :class="{ 'opacity-35 grayscale pointer-events-none': dimFilter?.(entry) }"
      >
        <EntriesEntryCard
          :entry="entry"
          @edit="openEditModal"
          @delete="openDeleteModal"
        />
      </div>

      <div
        v-if="hasMore && showViewAll"
        class="pt-2"
      >
        <UButton
          color="neutral"
          variant="ghost"
          block
          :trailing-icon="expanded ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          @click="expanded = !expanded"
        >
          {{ expanded ? $t('common.showLess') : $t('entries.viewAll', { count: entries.length }) }}
        </UButton>
      </div>
    </div>

    <!-- Edit Modal -->
    <UModal v-model:open="editModalOpen">
      <template #content>
        <!--
          Sentinel: Reka's auto-focus on dialog open lands on the first
          tabbable element. Without this, that's the CountryPicker, whose
          `open-on-focus` would pop the dropdown the moment the modal
          mounts. The sentinel absorbs the focus harmlessly; users tabbing
          forward still reach the picker normally.
        -->
        <button
          type="button"
          aria-hidden="true"
          class="sr-only"
        />
        <UCard>
          <template #header>
            <h3 class="font-semibold">
              {{ $t('entries.editEntry') }}
            </h3>
          </template>

          <div class="space-y-4">
            <UFormField
              :label="$t('form.country')"
              required
            >
              <PickersCountryPicker v-model="editCountry" />
            </UFormField>

            <UFormField :label="$t('form.city')">
              <PickersCityPicker
                v-model="editCity"
                :country-code="editCountry?.code"
              />
            </UFormField>

            <UFormField
              :label="$t('form.date')"
              required
            >
              <PickersDatePicker v-model="editDate" />
            </UFormField>
          </div>

          <template #footer>
            <div class="flex justify-end gap-2">
              <UButton
                color="neutral"
                variant="ghost"
                @click="editModalOpen = false"
              >
                {{ $t('common.cancel') }}
              </UButton>
              <UButton
                :loading="editLoading"
                @click="handleEdit"
              >
                {{ $t('common.saveChanges') }}
              </UButton>
            </div>
          </template>
        </UCard>
      </template>
    </UModal>

    <EntriesReplaceConfirmModal
      v-model:open="showReplaceModal"
      :existing="conflictEntry"
      @confirm="onConfirmReplace"
      @cancel="onCancelReplace"
    />

    <!-- Delete Confirmation Modal -->
    <UModal v-model:open="deleteModalOpen">
      <template #content>
        <UCard>
          <template #header>
            <h3 class="font-semibold text-primary">
              {{ $t('entries.deleteEntry') }}
            </h3>
          </template>

          <p>
            {{ $t('entries.deleteConfirm') }}
          </p>
          <p
            v-if="deletingEntry"
            class="mt-2 text-muted"
          >
            {{ getName(deletingEntry.countryCode) }}
            <span v-if="deletingEntry.city"> · {{ deletingEntry.city }}</span>
            · {{ deletingEntry.entryDate }}
          </p>

          <template #footer>
            <div class="flex justify-end gap-2">
              <UButton
                color="neutral"
                variant="ghost"
                @click="deleteModalOpen = false"
              >
                {{ $t('common.cancel') }}
              </UButton>
              <UButton
                color="primary"
                :loading="deleteLoading"
                @click="handleDelete"
              >
                {{ $t('common.delete') }}
              </UButton>
            </div>
          </template>
        </UCard>
      </template>
    </UModal>
  </div>
</template>
