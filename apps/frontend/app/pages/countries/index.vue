<script setup lang="ts">
import Fuse from 'fuse.js'
import { countries } from '~/data/countries'
import { taxResidencyRules } from '~/data/tax-residency'
import { countryRegions, REGIONS, type Region } from '~/data/regions'

const { t } = useI18n()
const localePath = useLocalePath()
const { entries } = useEntries()
const hasEntries = computed(() => entries.value.length > 0)

useSeoMeta({
  title: () => t('countriesPage.seoTitle'),
  description: () => t('countriesPage.seoDescription'),
  ogTitle: () => `${t('countriesPage.seoTitle')} | BorderLog`,
  ogDescription: () => t('countriesPage.seoDescription'),
})

useSchemaOrg([
  defineWebPage({
    name: () => t('countriesPage.seoTitle'),
    description: () => t('countriesPage.seoDescription'),
  }),
])

// Only surface countries that have been editorially reviewed (`lastReviewed`
// is set). Sparse-data countries are intentionally excluded from the index,
// the sitemap, and inbound links — they 404 if hit directly.
const countriesWithRules = countries.flatMap((country) => {
  const rule = taxResidencyRules[country.code]
  if (!rule?.lastReviewed) return []
  return [{
    ...country,
    rule,
    region: countryRegions[country.code] ?? null,
  }]
})

const fuse = new Fuse(countriesWithRules, {
  keys: ['name', 'code'],
  threshold: 0.2,
})

const query = ref('')

const regionTranslationKeys: Record<Region, string> = {
  'Africa': 'countriesPage.regionAfrica',
  'Americas': 'countriesPage.regionAmericas',
  'Asia': 'countriesPage.regionAsia',
  'Europe': 'countriesPage.regionEurope',
  'Middle East': 'countriesPage.regionMiddleEast',
  'Oceania': 'countriesPage.regionOceania',
}

const filtered = computed(() => {
  const trimmed = query.value.trim()
  if (!trimmed) return countriesWithRules
  return fuse.search(trimmed).map(result => result.item)
})

const filteredByRegion = computed(() => {
  const buckets = new Map<Region, typeof filtered.value>()
  for (const region of REGIONS) buckets.set(region, [])
  for (const country of filtered.value) {
    if (country.region) buckets.get(country.region)?.push(country)
  }
  return REGIONS
    .map(region => ({ region, countries: buckets.get(region) ?? [] }))
    .filter(group => group.countries.length > 0)
})
</script>

<template>
  <UContainer class="py-12 sm:py-16 lg:py-20">
    <div class="max-w-4xl mx-auto">
      <h1 class="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">
        {{ $t('countriesPage.heading') }}
      </h1>
      <p class="text-lg text-muted mb-8 max-w-2xl">
        {{ $t('countriesPage.subheading') }}
      </p>

      <div class="mb-8">
        <UInput
          v-model="query"
          icon="i-lucide-search"
          :placeholder="$t('countriesPage.searchPlaceholder')"
          size="lg"
          class="w-full max-w-md"
        />
      </div>

      <div
        v-if="filteredByRegion.length"
        class="space-y-10"
      >
        <section
          v-for="group in filteredByRegion"
          :key="group.region"
        >
          <h2 class="text-xl sm:text-2xl font-bold mb-4">
            {{ $t(regionTranslationKeys[group.region]) }}
            <span class="text-sm font-normal text-muted ml-2">{{ group.countries.length }}</span>
          </h2>
          <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <NuxtLinkLocale
              v-for="country in group.countries"
              :key="country.code"
              :to="`/countries/${country.code.toLowerCase()}`"
              class="flex items-center gap-3 px-4 py-3 rounded-lg border border-default bg-elevated hover:bg-accented transition-colors"
            >
              <UIcon
                :name="`i-circle-flags-${country.code.toLowerCase()}`"
                class="size-6 shrink-0"
              />
              <span class="flex-1 truncate font-medium">{{ country.name }}</span>
              <span class="text-xs text-muted shrink-0">{{ country.rule.days }}d</span>
            </NuxtLinkLocale>
          </div>
        </section>
      </div>

      <div
        v-else
        class="text-center py-12 text-muted"
      >
        {{ $t('countriesPage.noResults', { query }) }}
      </div>

      <div class="mt-16 text-center">
        <p class="text-muted mb-4">
          {{ hasEntries ? t('landing.ctaPromptReturning') : t('landing.ctaPrompt') }}
        </p>
        <UButton
          :to="localePath('/dashboard')"
          size="xl"
          :icon="hasEntries ? 'i-lucide-layout-dashboard' : 'i-lucide-plus'"
        >
          {{ hasEntries ? t('landing.ctaButtonReturning') : t('landing.ctaButton') }}
        </UButton>
      </div>
    </div>
  </UContainer>
</template>
