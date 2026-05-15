<script setup lang="ts">
import { countries } from '~/data/countries'
import { taxResidencyRules, type TaxResidencyRule } from '~/data/tax-residency'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { entries } = useEntries()
const hasEntries = computed(() => entries.value.length > 0)

const code = computed(() => {
  const param = route.params.code
  if (typeof param !== 'string') {
    throw createError({ statusCode: 404, statusMessage: 'Country not found' })
  }
  return param.toUpperCase()
})

const country = computed(() => {
  const match = countries.find(entry => entry.code === code.value)
  if (!match) throw createError({ statusCode: 404, statusMessage: 'Country not found' })
  return match
})

// `lastReviewed` is the editorial "we have curated this" stamp. Countries
// without it stay as data rows but don't get a public page or a sitemap entry.
const rule = computed(() => {
  const match = taxResidencyRules[code.value]
  if (!match || !match.lastReviewed) throw createError({ statusCode: 404, statusMessage: 'Country not found' })
  return match
})

const periodLabelKeys: Record<TaxResidencyRule['period'], string> = {
  calendar: 'countriesPage.periodCalendar',
  rolling: 'countriesPage.periodRolling',
  fiscal: 'countriesPage.periodFiscal',
  varies: 'countriesPage.periodVaries',
}

const periodLabel = computed(() => t(periodLabelKeys[rule.value.period]))

const title = computed(() =>
  t('countriesPage.h1Template', { country: country.value.name, days: rule.value.days }),
)
const description = computed(() =>
  t('countriesPage.seoDescriptionTemplate', {
    country: country.value.name,
    days: rule.value.days,
  }),
)

useSeoMeta({
  title,
  description,
  ogTitle: computed(() => `${title.value} | BorderLog`),
  ogDescription: description,
})

const hasFaq = computed(() => (rule.value.faq?.length ?? 0) > 0)

const reviewerName = computed(() => rule.value.reviewer ?? t('countriesPage.defaultReviewer'))

function formatReviewDate(value: string): string {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString(locale.value, { year: 'numeric', month: 'long', day: 'numeric' })
}

const schemaItems: Parameters<typeof useSchemaOrg>[0] = [
  defineBreadcrumb({
    itemListElement: computed(() => [
      { name: t('countriesPage.breadcrumbLabel'), item: localePath('/countries') },
      { name: country.value.name },
    ]),
  }),
  defineWebPage({
    name: title,
    description,
  }),
]

if (rule.value.faq && rule.value.faq.length > 0) {
  schemaItems.push({
    '@type': 'FAQPage',
    'mainEntity': rule.value.faq.map(item => ({
      '@type': 'Question',
      'name': item.q,
      'acceptedAnswer': { '@type': 'Answer', 'text': item.a },
    })),
  })
}

useSchemaOrg(schemaItems)

// Related countries: same measurement period, varied per-country via a stable
// per-code permutation so each page surfaces a different but deterministic set.
// Replaces the previous logic that always grabbed the first six matches in
// alphabetical order, which made every page link to the same handful.
function permutationKey(targetCode: string, seedCode: string): number {
  let hash = 2166136261
  for (let i = 0; i < targetCode.length; i++) hash = Math.imul(hash ^ targetCode.charCodeAt(i), 16777619)
  for (let i = 0; i < seedCode.length; i++) hash = Math.imul(hash ^ seedCode.charCodeAt(i), 16777619)
  return hash >>> 0
}

const relatedCountries = computed(() => {
  const currentRule = rule.value
  const seed = code.value
  const candidates: Array<(typeof countries)[number] & { rule: TaxResidencyRule, sortKey: number }> = []
  for (const candidate of countries) {
    if (candidate.code === seed) continue
    const candidateRule = taxResidencyRules[candidate.code]
    if (!candidateRule?.lastReviewed) continue
    if (candidateRule.period !== currentRule.period) continue
    candidates.push({
      ...candidate,
      rule: candidateRule,
      sortKey: permutationKey(candidate.code, seed),
    })
  }
  candidates.sort((a, b) => a.sortKey - b.sortKey)
  return candidates.slice(0, 6)
})
</script>

<template>
  <UContainer class="py-12 sm:py-16 lg:py-20">
    <div class="max-w-3xl mx-auto">
      <!-- Breadcrumb -->
      <nav class="mb-8">
        <UBreadcrumb
          :items="[
            { label: $t('countriesPage.breadcrumbLabel'), to: localePath('/countries') },
            { label: country.name },
          ]"
        />
      </nav>

      <!-- Header -->
      <div class="flex items-start gap-4 mb-4">
        <UIcon
          :name="`i-circle-flags-${code.toLowerCase()}`"
          class="size-12 sm:size-16 shrink-0 mt-1"
        />
        <div>
          <h1 class="text-3xl sm:text-4xl font-bold leading-tight">
            {{ title }}
          </h1>
          <p class="text-muted text-lg mt-1">
            {{ $t('countriesPage.thresholdSummary', { days: rule.days }) }}
          </p>
        </div>
      </div>

      <!-- Byline + last reviewed -->
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted mb-8">
        <span>{{ $t('countriesPage.reviewedByLabel') }}: {{ reviewerName }}</span>
        <span
          v-if="rule.lastReviewed"
          class="before:content-['·'] before:mr-4"
        >
          {{ $t('countriesPage.lastReviewedLabel') }}:
          <time :datetime="rule.lastReviewed">{{ formatReviewDate(rule.lastReviewed) }}</time>
        </span>
      </div>

      <!-- Key facts -->
      <div class="grid sm:grid-cols-3 gap-4 mb-12">
        <UCard>
          <div class="text-center">
            <div class="text-4xl font-bold text-primary">
              {{ rule.days }}
            </div>
            <div class="text-sm text-muted mt-1">
              {{ $t('countriesPage.daysToResidency') }}
            </div>
          </div>
        </UCard>
        <UCard>
          <div class="text-center">
            <div class="text-lg font-semibold capitalize">
              {{ rule.period }}
            </div>
            <div class="text-sm text-muted mt-1">
              {{ $t('countriesPage.measurementPeriod') }}
            </div>
          </div>
        </UCard>
        <UCard v-if="rule.schengen">
          <div class="text-center">
            <div class="text-lg font-semibold">
              {{ $t('countriesPage.schengenLabel') }}
            </div>
            <div class="text-sm text-muted mt-1">
              {{ $t('countriesPage.schengenVisaApplies') }}
            </div>
          </div>
        </UCard>
        <UCard v-else>
          <div class="text-center">
            <div class="text-lg font-semibold">
              {{ 365 - rule.days }}
            </div>
            <div class="text-sm text-muted mt-1">
              {{ $t('countriesPage.safeDaysPerYear') }}
            </div>
          </div>
        </UCard>
      </div>

      <!-- How it works (rule overview, always shown) -->
      <section class="mb-12">
        <h2 class="text-2xl font-bold mb-4">
          {{ $t('countriesPage.howRuleWorks', { days: rule.days, country: country.name }) }}
        </h2>
        <div class="prose prose-lg dark:prose-invert max-w-none">
          <p>{{ rule.notes }}</p>
          <p>
            <strong>{{ periodLabel }}</strong>.
            <template v-if="rule.period === 'calendar'">
              {{ $t('countriesPage.calendarExplainer') }}
            </template>
            <template v-else-if="rule.period === 'rolling'">
              {{ $t('countriesPage.rollingExplainer') }}
            </template>
            <template v-else-if="rule.period === 'fiscal'">
              {{ $t('countriesPage.fiscalExplainer', { country: country.name }) }}
            </template>
            <template v-else>
              {{ $t('countriesPage.variesExplainer', { country: country.name, days: rule.days }) }}
            </template>
          </p>
          <p>
            {{ $t('countriesPage.exceedWarning', { days: rule.days, country: country.name }) }}
          </p>
        </div>
      </section>

      <!-- Optional sections, rendered only when the editorial data is present. -->
      <section
        v-if="rule.measurementDetail"
        class="mb-12"
      >
        <h2 class="text-2xl font-bold mb-4">
          {{ $t('countriesPage.measurementDetailHeading') }}
        </h2>
        <div class="prose prose-lg dark:prose-invert max-w-none">
          <p>{{ rule.measurementDetail }}</p>
        </div>
      </section>

      <section
        v-if="rule.whatCountsAsDay"
        class="mb-12"
      >
        <h2 class="text-2xl font-bold mb-4">
          {{ $t('countriesPage.whatCountsHeading') }}
        </h2>
        <div class="prose prose-lg dark:prose-invert max-w-none">
          <p>{{ rule.whatCountsAsDay }}</p>
        </div>
      </section>

      <section
        v-if="rule.secondaryTests"
        class="mb-12"
      >
        <h2 class="text-2xl font-bold mb-4">
          {{ $t('countriesPage.secondaryTestsHeading') }}
        </h2>
        <div class="prose prose-lg dark:prose-invert max-w-none">
          <p>{{ rule.secondaryTests }}</p>
        </div>
      </section>

      <section
        v-if="rule.notableRegimes"
        class="mb-12"
      >
        <h2 class="text-2xl font-bold mb-4">
          {{ $t('countriesPage.notableRegimesHeading') }}
        </h2>
        <div class="prose prose-lg dark:prose-invert max-w-none">
          <p>{{ rule.notableRegimes }}</p>
        </div>
      </section>

      <section
        v-if="rule.treatyNote"
        class="mb-12"
      >
        <h2 class="text-2xl font-bold mb-4">
          {{ $t('countriesPage.treatyNoteHeading') }}
        </h2>
        <div class="prose prose-lg dark:prose-invert max-w-none">
          <p>{{ rule.treatyNote }}</p>
        </div>
      </section>

      <section
        v-if="hasFaq"
        class="mb-12"
      >
        <h2 class="text-2xl font-bold mb-4">
          {{ $t('countriesPage.faqHeading') }}
        </h2>
        <div class="space-y-6">
          <div
            v-for="(item, idx) in rule.faq"
            :key="idx"
          >
            <h3 class="font-semibold text-lg mb-2">
              {{ item.q }}
            </h3>
            <p class="text-muted">
              {{ item.a }}
            </p>
          </div>
        </div>
      </section>

      <p
        v-if="rule.officialSourceUrl"
        class="text-sm text-muted mb-12"
      >
        {{ $t('countriesPage.officialSourceLabel') }}:
        <a
          :href="rule.officialSourceUrl"
          target="_blank"
          rel="noopener nofollow"
          class="underline hover:text-primary"
        >{{ rule.officialSourceUrl }}</a>
      </p>

      <!-- Track your days CTA -->
      <UCard class="mb-12">
        <div class="text-center py-4">
          <h2 class="text-xl font-bold mb-2">
            {{ hasEntries ? $t('countriesPage.ctaSee', { country: country.name }) : $t('countriesPage.ctaTrack', { country: country.name }) }}
          </h2>
          <p class="text-muted mb-6">
            {{ $t('countriesPage.ctaDescription', { days: rule.days }) }}
          </p>
          <UButton
            :to="localePath('/dashboard')"
            size="xl"
            :icon="hasEntries ? 'i-lucide-layout-dashboard' : 'i-lucide-plus'"
          >
            {{ hasEntries ? t('landing.ctaButtonReturning') : t('landing.ctaButton') }}
          </UButton>
        </div>
      </UCard>

      <!-- Disclaimer -->
      <UAlert
        color="neutral"
        variant="subtle"
        icon="i-lucide-info"
        :title="$t('countriesPage.disclaimerTitle')"
        :description="$t('countriesPage.disclaimerBody')"
        class="mb-12"
      />

      <!-- Related countries -->
      <section v-if="relatedCountries.length > 0">
        <h2 class="text-2xl font-bold mb-4">
          {{ $t('countriesPage.relatedCountries') }}
        </h2>
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <UButton
            v-for="related in relatedCountries"
            :key="related.code"
            :to="localePath(`/countries/${related.code.toLowerCase()}`)"
            variant="soft"
            color="neutral"
            size="lg"
            class="justify-start"
          >
            <UIcon
              :name="`i-circle-flags-${related.code.toLowerCase()}`"
              class="size-5 shrink-0"
            />
            <span class="truncate">{{ related.name }}</span>
            <span class="ml-auto text-xs text-muted shrink-0">{{ related.rule.days }}d</span>
          </UButton>
        </div>
      </section>
    </div>
  </UContainer>
</template>
