<script setup lang="ts">
import type { Country } from '~/data/countries'

const props = defineProps<{
  modelValue?: Country | null
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: Country | null]
}>()

const { t } = useI18n()
const { countries, getFlagIcon, getCountryByCode } = useCountries()

// UInputMenu with value-key="code" binds the code string to v-model
const selectedCode = ref<string | undefined>(props.modelValue?.code)

// Sync from parent
watch(() => props.modelValue, (val) => {
  selectedCode.value = val?.code
})

// Emit full Country object when selection changes
watch(selectedCode, (code) => {
  if (code) {
    emit('update:modelValue', getCountryByCode(code))
  } else {
    emit('update:modelValue', null)
  }
})

// Format items for UInputMenu, sorted by localized name
const countryItems = computed(() =>
  countries.value.map(c => ({
    label: c.name,
    code: c.code,
    flag: c.flag,
  })),
)
</script>

<template>
  <UInputMenu
    v-model="selectedCode"
    :items="countryItems"
    :placeholder="placeholder || t('form.selectCountry')"
    value-key="code"
    :content="{ align: 'start' }"
    :ui="{ content: 'min-w-64 w-auto max-w-80' }"
    open-on-click
    open-on-focus
    class="w-full"
  >
    <template #leading>
      <UIcon
        v-if="modelValue"
        :name="getFlagIcon(modelValue.code)"
        class="size-5"
      />
      <UIcon
        v-else
        name="i-lucide-map-pin"
        class="size-5 text-muted"
      />
    </template>

    <template #item="{ item }">
      <UIcon
        :name="getFlagIcon(item.code)"
        class="size-5 shrink-0"
      />
      <span class="truncate">{{ item.label }}</span>
      <span class="ms-auto shrink-0 text-muted text-xs ps-2">{{ item.code }}</span>
    </template>
  </UInputMenu>
</template>
