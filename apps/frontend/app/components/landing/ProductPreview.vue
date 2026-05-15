<script setup lang="ts">
const { getName, getFlagIcon } = useCountries()

interface PreviewRow {
  countryCode: string
  days: number
  percent: number
  warning?: boolean
  daysUntil?: number
}

const rows: PreviewRow[] = [
  { countryCode: 'PT', days: 124, percent: 34 },
  { countryCode: 'DE', days: 167, percent: 46, warning: true, daysUntil: 16 },
  { countryCode: 'ES', days: 73, percent: 20 },
]
</script>

<template>
  <UCard
    class="shadow-2xl ring-1 ring-stone-200 dark:ring-stone-800"
    :ui="{ body: 'p-4 sm:p-5' }"
  >
    <template #header>
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <UIcon
            name="i-lucide-bar-chart-3"
            class="size-5 text-primary"
          />
          <h3 class="font-semibold text-sm sm:text-base">
            {{ $t('summary.title') }}
          </h3>
        </div>
        <span class="text-xs text-muted">{{ $t('summary.last365d') }}</span>
      </div>
    </template>

    <div class="space-y-2">
      <div
        v-for="(row, index) in rows"
        :key="row.countryCode"
        class="preview-row flex items-center gap-3 p-3 rounded-lg"
        :style="{ '--stagger-index': index }"
        :class="row.warning
          ? 'bg-warning/10 ring-1 ring-warning/30'
          : 'bg-stone-50 dark:bg-stone-800/50'"
      >
        <UIcon
          :name="getFlagIcon(row.countryCode)"
          class="size-8 shrink-0"
        />
        <div class="flex-1 min-w-0">
          <div class="font-medium text-sm sm:text-base truncate">
            {{ getName(row.countryCode) }}
          </div>
          <div
            v-if="row.warning && row.daysUntil"
            class="text-xs flex items-center gap-1 text-warning font-medium"
          >
            <UIcon
              name="i-lucide-alert-triangle"
              class="size-3"
            />
            {{ $t('landing.previewDaysUntilResidency', { days: row.daysUntil }) }}
          </div>
          <div
            v-else
            class="text-xs text-muted"
          >
            {{ row.countryCode }}
          </div>
        </div>
        <div class="text-right shrink-0">
          <div
            class="text-xl sm:text-2xl font-bold tabular-nums"
            :class="row.warning ? 'text-warning' : ''"
          >
            {{ row.days }}d
          </div>
          <div class="text-xs text-muted tabular-nums">
            {{ row.percent }}%
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>

<style scoped>
@keyframes preview-row-in {
  from {
    opacity: 0;
    transform: translateY(0.5rem);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.preview-row {
  opacity: 0;
  animation: preview-row-in 0.5s ease-out forwards;
  animation-delay: calc(0.15s + var(--stagger-index, 0) * 0.12s);
}

@media (prefers-reduced-motion: reduce) {
  .preview-row {
    opacity: 1;
    animation: none;
  }
}
</style>
