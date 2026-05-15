<script setup lang="ts">
import type { Entry } from '~/composables/useEntries'
import { formatDate } from '~/utils/date'

defineProps<{
  open: boolean
  existing: Entry | null
}>()

defineEmits<{
  'update:open': [value: boolean]
  'confirm': []
  'cancel': []
}>()

const { getName } = useCountries()
</script>

<template>
  <UModal
    :open="open"
    @update:open="(value: boolean) => $emit('update:open', value)"
  >
    <template #content>
      <UCard>
        <template #header>
          <h3 class="font-semibold">
            {{ $t('entries.replaceConfirm.title') }}
          </h3>
        </template>

        <p v-if="existing">
          {{ $t('entries.replaceConfirm.body', {
            date: formatDate(existing.entryDate),
            existingCountry: getName(existing.countryCode),
          }) }}
        </p>

        <template #footer>
          <div class="flex justify-end gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              @click="$emit('cancel')"
            >
              {{ $t('common.cancel') }}
            </UButton>
            <UButton
              color="primary"
              @click="$emit('confirm')"
            >
              {{ $t('entries.replaceConfirm.replace') }}
            </UButton>
          </div>
        </template>
      </UCard>
    </template>
  </UModal>
</template>
