<script setup lang="ts">
import { formatDate } from '~/utils/date'

const { t } = useI18n()
const { insights } = useInsights()
const { getFlagIcon, getName } = useCountries()

const hasAlerts = computed(() => insights.value.length > 0)
</script>

<template>
  <UPopover
    v-if="hasAlerts"
    :content="{ align: 'end' }"
  >
    <UChip
      :text="String(insights.length)"
      color="error"
      size="2xs"
    >
      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-bell"
        :aria-label="t('insights.alertsAria')"
      />
    </UChip>

    <template #content>
      <div class="p-3 w-80 max-h-96 overflow-y-auto space-y-3">
        <h3 class="font-semibold text-sm flex items-center gap-2">
          <UIcon
            name="i-lucide-bell"
            class="size-4 text-primary"
          />
          {{ $t('insights.alertsTitle') }}
        </h3>

        <div
          v-for="insight in insights"
          :key="insight.countryCode"
          class="p-2 rounded-lg bg-elevated space-y-1"
        >
          <div class="flex items-center gap-2">
            <UIcon
              :name="getFlagIcon(insight.countryCode)"
              class="size-5 shrink-0"
            />
            <span class="font-medium text-sm">{{ getName(insight.countryCode) }}</span>
            <UBadge
              :color="insight.isResident ? 'primary' : insight.severity === 'critical' ? 'primary' : 'neutral'"
              variant="soft"
              size="xs"
              class="ms-auto"
            >
              {{ insight.isResident ? $t('summary.resident') : $t('insights.daysLeft', { days: insight.daysRemaining }) }}
            </UBadge>
          </div>

          <p class="text-xs text-muted">
            {{ $t('insights.daysOf183Used', { days: insight.daysInWindow }) }}
          </p>

          <p
            v-if="insight.returnDate"
            class="text-xs text-muted"
          >
            <UIcon
              name="i-lucide-calendar"
              class="size-3.5 inline-block align-text-bottom me-0.5"
            />
            {{ $t('insights.headroomReturns', { date: formatDate(insight.returnDate) }) }}
          </p>
        </div>
      </div>
    </template>
  </UPopover>
</template>
