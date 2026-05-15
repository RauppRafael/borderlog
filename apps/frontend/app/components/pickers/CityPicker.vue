<script setup lang="ts">
const { t } = useI18n()

const props = defineProps<{
  modelValue?: string | null
  countryCode?: string
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string | null]
}>()

const { fetchCities, getCached } = useCities()

const inputValue = ref<string>(props.modelValue ?? '')
const searchTerm = ref('')
const cities = ref<string[]>([])
const popular = ref<string[]>([])
const loading = ref(false)

// UInputMenu hands back an item object (not the string value) when the user
// selects a suggestion or creates a new one via `create-item`, despite the
// `string` typing of v-model. We normalise whatever comes in to a string.
function toCityString(value: unknown): string | null {
  if (value == null || value === '') return null
  if (typeof value === 'string') return value
  if (typeof value !== 'object') return null
  if ('value' in value && typeof value.value === 'string') return value.value
  if ('label' in value && typeof value.label === 'string') return value.label
  return null
}

async function loadCities(code: string | undefined) {
  if (!code) {
    cities.value = []
    popular.value = []
    return
  }

  // Use cache synchronously when available so the picker is instant on revisit.
  const cached = getCached(code)
  if (cached) {
    cities.value = cached.cities
    popular.value = cached.popular
    return
  }

  loading.value = true
  try {
    const data = await fetchCities(code)
    cities.value = data.cities
    popular.value = data.popular
  } finally {
    loading.value = false
  }
}

// Show only popular cities until the user starts typing — rendering thousands
// of items at once is slow, and the popular list is enough for the common case.
// Once a search term is present, fall through to the full list so filtering
// can match anything.
const cityItems = computed(() => {
  const source = searchTerm.value ? cities.value : popular.value
  return source.map(name => ({
    label: name,
    value: name,
  }))
})

// Load cities for the initial country, then on every change.
watch(
  () => props.countryCode,
  (code, prev) => {
    if (code !== prev) {
      inputValue.value = ''
      emit('update:modelValue', null)
    }
    loadCities(code)
  },
  { immediate: true },
)

// Sync external changes
watch(() => props.modelValue, (value) => {
  if (value !== inputValue.value) {
    inputValue.value = value ?? ''
  }
})

// Emit on input change, normalising object values from UInputMenu
watch(inputValue, (value) => {
  const source: unknown = value
  const normalized = toCityString(source)
  if (typeof source === 'object' && source !== null) {
    inputValue.value = normalized ?? ''
  }
  emit('update:modelValue', normalized)
})

function onCreateCity(city: string) {
  inputValue.value = city
}
</script>

<template>
  <UInputMenu
    v-model="inputValue"
    v-model:search-term="searchTerm"
    :items="cityItems"
    :loading="loading"
    :placeholder="placeholder || t('form.cityOptional')"
    value-key="value"
    create-item
    open-on-click
    open-on-focus
    class="w-full"
    @create="onCreateCity"
  >
    <template #leading>
      <UIcon
        name="i-lucide-building-2"
        class="size-5 text-muted"
      />
    </template>
  </UInputMenu>
</template>
