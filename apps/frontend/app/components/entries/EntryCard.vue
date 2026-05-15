<script setup lang="ts">
import dayjs from 'dayjs'
import type { Entry } from '~/composables/useEntries'

const props = defineProps<{
  entry: Entry
}>()

defineEmits<{
  edit: [entry: Entry]
  delete: [entry: Entry]
}>()

const { locale } = useI18n()
const { getName, getFlagIcon } = useCountries()

const formattedDate = computed(() => {
  return dayjs(props.entry.entryDate).locale(locale.value.toLowerCase()).format('ddd, MMM D, YYYY')
})

const localizedCountryName = computed(() => getName(props.entry.countryCode))

const isFuture = computed(() => {
  return dayjs(props.entry.entryDate).isAfter(dayjs(), 'day')
})
</script>

<template>
  <div
    class="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg border border-default bg-elevated hover:bg-accented transition-colors"
    :class="{ 'border-dashed opacity-75': isFuture }"
  >
    <!-- Flag -->
    <UIcon
      :name="getFlagIcon(entry.countryCode)"
      class="size-6 sm:size-8 shrink-0"
    />

    <!-- Details -->
    <div class="flex-1 min-w-0">
      <div class="flex items-center gap-1.5">
        <NuxtLinkLocale
          :to="`/countries/${entry.countryCode.toLowerCase()}`"
          class="font-medium text-sm sm:text-base hover:text-primary transition-colors"
        >
          {{ localizedCountryName }}
        </NuxtLinkLocale>
        <small v-if="isFuture">
          <UBadge
            color="primary"
            variant="soft"
            size="xs"
          >
            {{ $t('entries.future') }}
          </UBadge>
        </small>
      </div>
      <div class="text-xs sm:text-sm text-muted truncate">
        <span v-if="entry.city">{{ entry.city }} · </span>
        <span>{{ formattedDate }}</span>
      </div>
    </div>

    <!-- Actions -->
    <div class="flex items-center shrink-0">
      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-pencil"
        size="xs"
        @click="$emit('edit', entry)"
      />
      <UButton
        color="primary"
        variant="ghost"
        icon="i-lucide-trash-2"
        size="xs"
        @click="$emit('delete', entry)"
      />
    </div>
  </div>
</template>
