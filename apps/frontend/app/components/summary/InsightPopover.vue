<script setup lang="ts">
import { formatDate } from '~/utils/date'
import type { CountryDetail } from '~/utils/insights'

const { t } = useI18n()
const { getName } = useCountries()

const props = defineProps<{
  detail: CountryDetail
}>()

const progressColor = computed<'error' | 'warning' | 'primary' | 'success'>(() => {
  if (props.detail.isResident) return 'error'
  if (props.detail.daysToThreshold <= 30) return 'warning'
  if (props.detail.rollingDays >= 60) return 'primary'
  return 'success'
})

const localizedName = computed(() => getName(props.detail.countryCode))

const statusText = computed(() => {
  if (props.detail.isResident) {
    return t('insights.statusExceeded')
  }
  if (props.detail.daysToThreshold <= 30) {
    return t('insights.statusRemaining', { days: props.detail.daysToThreshold })
  }
  if (props.detail.rollingDays === 0) {
    return t('insights.statusFullBudget')
  }
  return t('insights.statusHeadroom', { days: props.detail.daysToThreshold })
})
</script>

<template>
  <div class="p-3 space-y-3 w-72">
    <!-- Header -->
    <div>
      <div class="font-semibold text-sm">
        {{ localizedName }}
      </div>
      <div class="text-xs text-muted">
        {{ $t('insights.daysInPeriod', { days: detail.daysInPeriod, period: detail.periodLabel, percent: detail.percentOfPeriod }) }}
      </div>
    </div>

    <!-- Rolling 365-day progress -->
    <div class="space-y-1.5">
      <div class="flex items-baseline justify-between text-xs">
        <span class="font-medium">{{ $t('insights.rollingWindow') }}</span>
        <span class="text-muted">{{ detail.rollingDays }} / 183</span>
      </div>
      <UProgress
        :model-value="Math.min(100, (detail.rollingDays / 183) * 100)"
        :color="progressColor"
        size="sm"
      />
      <p
        class="text-[11px]"
        :class="detail.isResident ? 'text-primary font-medium' : detail.daysToThreshold <= 30 ? 'text-warning' : 'text-muted'"
      >
        {{ statusText }}
      </p>
    </div>

    <!-- Residency window -->
    <div
      v-if="detail.residencyWindow"
      class="rounded p-2 bg-elevated text-xs space-y-0.5"
    >
      <div class="flex items-center gap-1.5 font-medium">
        <UIcon
          name="i-lucide-shield-alert"
          class="size-3.5 text-primary"
        />
        {{ $t('insights.residentWindow') }}
      </div>
      <div class="text-muted">
        {{ formatDate(detail.residencyWindow.from) }} – {{ formatDate(detail.residencyWindow.to) }}
      </div>
    </div>

    <!-- Headroom recovery milestones -->
    <div
      v-if="detail.milestones.length > 0"
      class="rounded p-2 bg-elevated space-y-1.5"
    >
      <div class="flex items-center gap-1.5 text-xs font-medium">
        <UIcon
          name="i-lucide-calendar"
          class="size-3.5 shrink-0"
        />
        {{ $t('insights.headroomRecovery') }}
      </div>
      <p class="text-[11px] text-muted">
        {{ $t('insights.headroomRecoveryDesc') }}
      </p>
      <table class="w-full text-xs">
        <thead>
          <tr class="text-muted">
            <th class="text-start font-medium py-0.5">
              {{ $t('insights.tableAfter') }}
            </th>
            <th class="text-end font-medium py-0.5">
              {{ $t('insights.tableYouCanStay') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="milestone in detail.milestones"
            :key="milestone.date"
            class="border-t border-default/50"
          >
            <td class="py-0.5">
              {{ formatDate(milestone.date) }}
            </td>
            <td class="text-end font-medium">
              {{ milestone.daysAvailable }}d
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Future planned -->
    <p
      v-if="detail.futureDaysPlanned > 0"
      class="text-[11px] text-muted italic"
    >
      {{ $t('insights.futurePlanned', { days: detail.futureDaysPlanned }) }}
    </p>
  </div>
</template>
