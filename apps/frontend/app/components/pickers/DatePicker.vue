<script setup lang="ts">
import type { DateRange, DateValue } from 'reka-ui'
import { isDateValue } from '~/utils/date'

const { t } = useI18n()

defineProps<{
  modelValue: DateValue
}>()

const emit = defineEmits<{
  'update:modelValue': [value: DateValue]
}>()

const calendarOpen = ref(false)
const wrapper = useTemplateRef('wrapper')

function onCalendarChange(value: DateValue | DateRange | DateValue[] | null | undefined) {
  if (isDateValue(value)) {
    emit('update:modelValue', value)
  }
  calendarOpen.value = false
}
</script>

<template>
  <div
    ref="wrapper"
    class="w-full"
  >
    <UInputDate
      :model-value="modelValue"
      class="w-full"
      @update:model-value="(v: unknown) => { if (isDateValue(v)) emit('update:modelValue', v) }"
      @focusin="calendarOpen = true"
    >
      <template #trailing>
        <UPopover
          v-model:open="calendarOpen"
          :reference="wrapper ?? undefined"
          :content="{ align: 'start' }"
        >
          <UButton
            color="neutral"
            variant="link"
            size="sm"
            icon="i-lucide-calendar"
            :aria-label="t('form.selectDate')"
            class="px-0"
            @mousedown.prevent
          />

          <template #content>
            <UCalendar
              :model-value="modelValue"
              class="p-2"
              @update:model-value="onCalendarChange"
            />
          </template>
        </UPopover>
      </template>
    </UInputDate>
  </div>
</template>
