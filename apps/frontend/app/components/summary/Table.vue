<script setup lang="ts">
import dayjs from 'dayjs'
import type { Summary } from '~/composables/useSummary'
import { getDatesPerCountry, calculateHeadroomMilestones, type CountryDetail } from '~/utils/insights'
import { findRollingResidencies, type CountryResidency } from '~/utils/residency'
import { formatDate } from '~/utils/date'

interface PeriodRange {
  from: string
  to: string
}

const { locale } = useI18n()
const { getSummary } = useSummary()
const { entries, hasFetchedEntries } = useEntries()
const { getName, getFlagIcon } = useCountries()

const hasAnyEntries = computed(() => hasFetchedEntries.value && entries.value.length > 0)

const mockCountries = [
  { countryCode: 'PT', days: 124, percent: 34 },
  { countryCode: 'DE', days: 87, percent: 24 },
  { countryCode: 'ES', days: 65, percent: 18 },
]

function defaultPeriod(): PeriodRange {
  const today = dayjs()
  return {
    from: today.subtract(364, 'day').format('YYYY-MM-DD'),
    to: today.format('YYYY-MM-DD'),
  }
}

const selectedPeriod = ref<PeriodRange>(defaultPeriod())
const summary = ref<Summary | null>(null)

const periodLabel = computed(() => {
  const from = dayjs(selectedPeriod.value.from).locale(locale.value.toLowerCase()).format('MMM D, YYYY')
  const to = dayjs(selectedPeriod.value.to).locale(locale.value.toLowerCase()).format('MMM D, YYYY')
  return `${from} – ${to}`
})

function onSliderRange(from: string, to: string) {
  selectedPeriod.value = { from, to }
}

function applyLast365d() {
  selectedPeriod.value = defaultPeriod()
}

function applyYear(year: number) {
  // Always 365-day window starting Jan 1 of the selected year
  const from = dayjs(`${year}-01-01`)
  selectedPeriod.value = {
    from: from.format('YYYY-MM-DD'),
    to: from.add(364, 'day').format('YYYY-MM-DD'),
  }
}

const yearItems = computed(() => {
  const currentYear = new Date().getFullYear()
  if (entries.value.length === 0) {
    return [{ label: String(currentYear), value: currentYear }]
  }
  const entryYears = entries.value.map(entry => dayjs(entry.entryDate).year())
  const minYear = Math.min(...entryYears, currentYear)
  const maxYear = Math.max(...entryYears, currentYear)
  const years: { label: string, value: number }[] = []
  for (let year = maxYear; year >= minYear; year--) {
    years.push({ label: String(year), value: year })
  }
  return years
})

const selectedYear = computed<number | undefined>(() => {
  const range = selectedPeriod.value
  if (range.from.endsWith('-01-01') && range.to.endsWith('-12-31') && range.from.slice(0, 4) === range.to.slice(0, 4)) {
    return Number(range.from.slice(0, 4))
  }
  return undefined
})

const isLast365dActive = computed(() => {
  const today = dayjs().format('YYYY-MM-DD')
  const range = selectedPeriod.value
  return range.to === today && dayjs(range.to).diff(dayjs(range.from), 'day') === 364
})

const residencyMap = computed(() => {
  const map = new Map<string, CountryResidency>()
  if (!summary.value) return map
  const from = dayjs(summary.value.period.from)
  const to = dayjs(summary.value.period.to)
  for (const residency of findRollingResidencies(entries.value, from, to)) {
    map.set(residency.countryCode, residency)
  }
  return map
})

const countryDetailMap = computed(() => {
  const map = new Map<string, CountryDetail>()
  if (!summary.value) return map

  // The selected window is itself the rolling 365-day window now
  const windowStart = dayjs(summary.value.period.from)
  const windowEnd = dayjs(summary.value.period.to)
  const rollingByCountry = getDatesPerCountry(entries.value, windowStart, windowEnd)

  // Future planned days: count days between consecutive entries that fall after the window end
  const sorted = [...entries.value].sort((a, b) => a.entryDate.localeCompare(b.entryDate))
  const futureDaysMap = new Map<string, number>()
  for (let index = 0; index < sorted.length; index++) {
    const entry = sorted[index]
    if (!entry) continue
    const entryDate = dayjs(entry.entryDate)
    if (!entryDate.isAfter(windowEnd)) continue
    const next = sorted[index + 1]
    if (!next) break
    const diff = dayjs(next.entryDate).diff(entryDate, 'day')
    if (diff > 0) {
      futureDaysMap.set(entry.countryCode, (futureDaysMap.get(entry.countryCode) ?? 0) + diff)
    }
  }

  const totalDays = summary.value.totalDays
  for (const country of summary.value.countries) {
    const rollingDates = rollingByCountry.get(country.countryCode)?.dates ?? []
    const rollingDays = rollingDates.length
    const isResident = rollingDays >= 183
    const residency = residencyMap.value.get(country.countryCode)
    map.set(country.countryCode, {
      countryCode: country.countryCode,
      countryName: country.countryName,
      daysInPeriod: country.days,
      percentOfPeriod: Math.round((country.days / totalDays) * 100),
      periodLabel: periodLabel.value,
      rollingDays,
      daysToThreshold: Math.max(0, 183 - rollingDays),
      isResident,
      residencyWindow: residency ? { from: residency.windowFrom, to: residency.windowTo } : null,
      futureDaysPlanned: futureDaysMap.get(country.countryCode) ?? 0,
      milestones: calculateHeadroomMilestones(rollingDates, rollingDays, windowEnd),
    })
  }

  return map
})

interface CountryRow {
  country: Summary['countries'][number]
  residency: CountryResidency | null
  detail: CountryDetail | null
  inResidencyHeadroom: boolean
}

const countryRows = computed<CountryRow[]>(() => {
  if (!summary.value) return []
  return summary.value.countries.map((country) => {
    const residency = residencyMap.value.get(country.countryCode) ?? null
    const detail = countryDetailMap.value.get(country.countryCode) ?? null
    const inResidencyHeadroom
      = detail !== null
        && !detail.isResident
        && detail.daysToThreshold > 0
        && detail.daysToThreshold <= 30
    return { country, residency, detail, inResidencyHeadroom }
  })
})

const isTouch = ref(false)
onMounted(() => {
  isTouch.value = 'ontouchstart' in window || navigator.maxTouchPoints > 0
})

const loading = ref(true)

function loadSummary() {
  summary.value = getSummary(selectedPeriod.value)
  loading.value = false
}

watch([selectedPeriod, () => entries.value.length], loadSummary, { deep: true })

onMounted(() => {
  loadSummary()
})
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon
          name="i-lucide-bar-chart-3"
          class="size-4 sm:size-5 text-primary shrink-0"
        />
        <h2 class="text-sm sm:text-base font-semibold">
          {{ $t('summary.title') }}
        </h2>
      </div>
    </template>

    <!-- Loading: skeleton controls + slider + rows -->
    <template v-if="loading || !hasFetchedEntries">
      <div class="flex flex-wrap items-center gap-1 mb-4">
        <USkeleton class="h-9 w-24 rounded-md" />
        <USkeleton class="h-9 w-28 rounded-md" />
      </div>
      <USkeleton class="h-12 w-full mb-4 rounded-md" />

      <div class="space-y-2">
        <div
          v-for="i in 3"
          :key="i"
          class="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-stone-50 dark:bg-stone-800/50"
        >
          <USkeleton class="size-6 sm:size-8 rounded-full shrink-0" />
          <div class="flex-1 flex flex-col">
            <div class="h-5 sm:h-6 flex items-center">
              <USkeleton class="h-3.5 sm:h-4 w-24" />
            </div>
            <div class="h-4 flex items-center">
              <USkeleton class="h-3 w-4" />
            </div>
          </div>
          <div class="flex flex-col">
            <div class="h-6 sm:h-7 flex items-center justify-end">
              <USkeleton class="h-4 sm:h-5 w-11" />
            </div>
            <div class="h-4 flex items-center justify-end">
              <USkeleton class="h-3 w-7" />
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Loaded state -->
    <template v-else>
      <div :class="{ relative: !hasAnyEntries }">
        <div :class="{ 'blur-sm opacity-70 pointer-events-none select-none': !hasAnyEntries }">
          <!-- Controls -->
          <div class="flex flex-wrap items-center gap-1 mb-4">
            <UButton
              :color="isLast365dActive ? 'primary' : 'neutral'"
              :variant="isLast365dActive ? 'solid' : 'outline'"
              size="md"
              @click="applyLast365d"
            >
              {{ $t('summary.last365d') }}
            </UButton>

            <USelectMenu
              :model-value="selectedYear"
              :items="yearItems"
              :placeholder="$t('summary.year')"
              value-key="value"
              size="md"
              class="w-28"
              @update:model-value="(val: unknown) => typeof val === 'number' && applyYear(val)"
            />
          </div>

          <SummaryDateRangeSlider
            :entries="entries"
            :from="selectedPeriod.from"
            :to="selectedPeriod.to"
            class="mb-4"
            @update:range="onSliderRange"
          />

          <!-- Body: mock rows / no-data-for-period / real table -->
          <div
            v-if="!hasAnyEntries"
            class="space-y-2"
            aria-hidden="true"
          >
            <div
              v-for="mock in mockCountries"
              :key="mock.countryCode"
              class="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-stone-50 dark:bg-stone-800/50"
            >
              <UIcon
                :name="getFlagIcon(mock.countryCode)"
                class="size-6 sm:size-8 shrink-0"
              />
              <div class="flex-1 min-w-0">
                <div class="font-medium text-sm sm:text-base truncate">
                  {{ getName(mock.countryCode) }}
                </div>
                <div class="text-xs text-muted">
                  {{ mock.countryCode }}
                </div>
              </div>
              <div class="text-end shrink-0">
                <div class="text-base sm:text-lg font-bold">
                  {{ mock.days }}d
                </div>
                <div class="text-xs text-muted">
                  {{ mock.percent }}%
                </div>
              </div>
            </div>
          </div>

          <div
            v-else-if="!summary || summary.countries.length === 0"
            class="text-center py-8 text-muted"
          >
            <UIcon
              name="i-lucide-globe"
              class="size-12 mx-auto mb-2 opacity-50"
            />
            <p>{{ $t('summary.noData') }}</p>
            <p class="text-sm">
              {{ $t('summary.tryDifferentRange') }}
            </p>
          </div>

          <div
            v-else
            class="space-y-4"
          >
            <!-- Country rows -->
            <div class="space-y-2">
              <UPopover
                v-for="row in countryRows"
                :key="row.country.countryCode"
                :mode="isTouch ? undefined : 'hover'"
                :open-delay="300"
                :close-delay="150"
                :content="{ align: 'end' }"
              >
                <div class="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-stone-50 dark:bg-stone-800/50 cursor-help">
                  <UIcon
                    :name="getFlagIcon(row.country.countryCode)"
                    class="size-6 sm:size-8 shrink-0"
                  />
                  <div class="flex-1 min-w-0">
                    <NuxtLinkLocale
                      :to="`/countries/${row.country.countryCode.toLowerCase()}`"
                      class="font-medium text-sm sm:text-base truncate hover:text-primary transition-colors inline"
                      @click.stop
                    >
                      {{ getName(row.country.countryCode) }}
                    </NuxtLinkLocale>
                    <div class="text-xs text-muted">
                      {{ row.country.countryCode }}
                    </div>
                  </div>
                  <div
                    v-if="row.residency"
                    class="text-end shrink-0"
                  >
                    <UBadge
                      color="error"
                      variant="soft"
                      size="xs"
                    >
                      {{ $t('summary.resident') }}
                    </UBadge>
                    <div class="text-[10px] text-muted mt-0.5">
                      {{ formatDate(row.residency.windowFrom) }} – {{ formatDate(row.residency.windowTo) }}
                    </div>
                  </div>
                  <div class="text-end shrink-0">
                    <div
                      class="text-base sm:text-lg font-bold"
                      :class="row.residency
                        ? 'text-error'
                        : row.inResidencyHeadroom
                          ? 'text-warning'
                          : ''"
                    >
                      {{ row.country.days }}d
                    </div>
                    <div class="text-xs text-muted">
                      {{ Math.round((row.country.days / summary.totalDays) * 100) }}%
                    </div>
                  </div>
                </div>

                <template
                  v-if="row.detail"
                  #content
                >
                  <SummaryInsightPopover :detail="row.detail" />
                </template>
              </UPopover>
            </div>

            <!-- Residency Warning -->
            <SummaryResidencyWarning
              v-if="residencyMap.size === 0"
              :period-label="periodLabel"
            />
          </div>
        </div>

        <!-- Overlay (only for no-entries state) -->
        <div
          v-if="!hasAnyEntries"
          class="absolute inset-0 flex items-center justify-center px-4"
        >
          <div class="text-center">
            <UIcon
              name="i-lucide-globe"
              class="size-10 mx-auto mb-2 text-primary"
            />
            <p class="font-semibold">
              {{ $t('entries.noEntries') }}
            </p>
            <p class="text-sm text-muted">
              {{ $t('summary.addFirstToSee') }}
            </p>
          </div>
        </div>
      </div>
    </template>

    <template #footer>
      <div
        class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 text-xs sm:text-sm text-muted"
        :class="{ 'blur-sm opacity-70 pointer-events-none select-none': !hasAnyEntries }"
      >
        <span>{{ $t('summary.period', { from: summary?.period?.from, to: summary?.period?.to }) }}</span>
        <span>{{ $t('summary.total', { days: summary?.totalDays || 0 }) }}</span>
      </div>
    </template>
  </UCard>
</template>
