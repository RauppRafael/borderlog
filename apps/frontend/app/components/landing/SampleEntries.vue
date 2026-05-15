<script setup lang="ts">
import dayjs from 'dayjs'

const { locale } = useI18n()
const { getName, getFlagIcon } = useCountries()

interface SampleEntry {
  countryCode: string
  city: string
  date: string // YYYY-MM-DD
}

const entries: SampleEntry[] = [
  { countryCode: 'PT', city: 'Lisbon', date: '2026-04-09' },
  { countryCode: 'DE', city: 'Berlin', date: '2026-03-15' },
  { countryCode: 'ES', city: 'Barcelona', date: '2026-02-22' },
]

function formatDate(date: string): string {
  return dayjs(date).locale(locale.value.toLowerCase()).format('MMM D, YYYY')
}
</script>

<template>
  <UCard
    class="shadow-xl ring-1 ring-stone-200 dark:ring-stone-800"
    :ui="{ body: 'p-3 sm:p-4' }"
  >
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon
          name="i-lucide-history"
          class="size-4 text-primary"
        />
        <h3 class="text-sm font-semibold">
          {{ $t('dashboard.recentEntries') }}
        </h3>
      </div>
    </template>

    <div class="space-y-2">
      <div
        v-for="entry in entries"
        :key="entry.date"
        class="flex items-center gap-3 p-2.5 rounded-lg border border-default bg-elevated"
      >
        <UIcon
          :name="getFlagIcon(entry.countryCode)"
          class="size-7 shrink-0"
        />
        <div class="flex-1 min-w-0">
          <div class="text-sm font-medium truncate">
            {{ getName(entry.countryCode) }}
          </div>
          <div class="text-xs text-muted truncate">
            {{ entry.city }} · {{ formatDate(entry.date) }}
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>
