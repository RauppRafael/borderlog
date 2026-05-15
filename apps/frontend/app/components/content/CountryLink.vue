<script setup lang="ts">
import { countries } from '~/data/countries'
import { taxResidencyRules } from '~/data/tax-residency'

const props = defineProps<{
  /** ISO 3166-1 alpha-2 country code (case-insensitive). */
  code: string
  /** Override the displayed text. Defaults to the country's canonical name. */
  label?: string
}>()

const localePath = useLocalePath()

const country = computed(() => {
  const upper = props.code.toUpperCase()
  return countries.find(entry => entry.code === upper)
})

// Only link out to countries whose dedicated page actually exists
// (`lastReviewed` is the editorial-coverage stamp). Sparse countries still
// render the flag + name in prose, but as plain text — no broken links.
const hasPage = computed(() =>
  country.value ? Boolean(taxResidencyRules[country.value.code]?.lastReviewed) : false,
)
</script>

<template>
  <NuxtLink
    v-if="country && hasPage"
    :to="localePath(`/countries/${country.code.toLowerCase()}`)"
    class="underline decoration-primary/40 hover:decoration-primary underline-offset-4"
  >
    <UIcon
      :name="`i-circle-flags-${country.code.toLowerCase()}`"
      class="size-4 inline-block align-text-bottom mr-1"
    />{{ label ?? country.name }}</NuxtLink>
  <span v-else-if="country">
    <UIcon
      :name="`i-circle-flags-${country.code.toLowerCase()}`"
      class="size-4 inline-block align-text-bottom mr-1"
    />{{ label ?? country.name }}</span>
  <span v-else>{{ label ?? code }}</span>
</template>
