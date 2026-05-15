<script setup lang="ts">
import dayjs from 'dayjs'
import { countries } from '~/data/countries'
import { schengenCountryCodes, taxResidencyRules } from '~/data/tax-residency'
import { calculateCheckpointSpans } from '~/utils/checkpoint'

const { t } = useI18n()
const localePath = useLocalePath()
const { init } = useAuth()
const { entries, fetchEntries } = useEntries()
const { open: openEntryFormPanel } = useEntryFormPanel()
const route = useRoute()
const router = useRouter()

useSeoMeta({
  title: () => t('schengenPage.seoTitle'),
  description: () => t('schengenPage.seoDescription'),
  ogTitle: () => `${t('schengenPage.seoTitle')} | BorderLog`,
  ogDescription: () => t('schengenPage.seoDescription'),
})

useSchemaOrg([
  defineWebPage({
    name: () => t('schengenPage.seoTitle'),
    description: () => t('schengenPage.seoDescription'),
  }),
])

const schengenSet = new Set(schengenCountryCodes)
// The calculator works for every Schengen country, but the footer only links
// to ones with editorial coverage (`lastReviewed` set) so we don't ship dead
// links to 404s.
const schengenCountries = countries.filter(
  c => schengenSet.has(c.code) && taxResidencyRules[c.code]?.lastReviewed,
)

// Explainer cards stack in a single column so the reading rhythm stays
// consistent and the rolling-window lede reads first without competing with
// neighbouring cards.
const explainerItems = computed(() => [
  {
    key: 'rolling',
    icon: 'i-lucide-rotate-cw',
    heading: t('schengenPage.howRollingWorksHeading'),
    body: t('schengenPage.howRollingWorksBody'),
  },
  {
    key: 'example',
    icon: 'i-lucide-calculator',
    heading: t('schengenPage.workedExampleHeading'),
    body: t('schengenPage.workedExampleBody'),
  },
  {
    key: 'countries',
    icon: 'i-lucide-map',
    heading: t('schengenPage.whichCountriesHeading'),
    body: t('schengenPage.whichCountriesBody'),
  },
  {
    key: 'mistakes',
    icon: 'i-lucide-triangle-alert',
    heading: t('schengenPage.commonMistakesHeading'),
    body: t('schengenPage.commonMistakesBody'),
  },
  {
    key: 'overstay',
    icon: 'i-lucide-shield-alert',
    heading: t('schengenPage.overstayHeading'),
    body: t('schengenPage.overstayBody'),
  },
])

const relatedLinks = computed(() => [
  {
    to: localePath('/blog/schengen-90-180-rule-guide'),
    icon: 'i-lucide-book-open',
    label: t('schengenPage.relatedLinkSchengenGuide'),
  },
  {
    to: localePath('/blog/183-day-rule-explained'),
    icon: 'i-lucide-book-open',
    label: t('schengenPage.relatedLink183Day'),
  },
  {
    to: localePath('/countries'),
    icon: 'i-lucide-globe',
    label: t('schengenPage.relatedLinkThresholds'),
  },
])

onMounted(async () => {
  await init()
  await fetchEntries()

  if (route.query.addEntry && window.innerWidth < 1024) {
    openEntryFormPanel()
  }
  if (route.query.addEntry) {
    const { addEntry: _, ...rest } = route.query
    router.replace({ query: rest })
  }
})

// 90/180 calculation from existing entries
const result = computed(() => {
  if (entries.value.length === 0) return null

  const today = dayjs()
  const windowStart = today.subtract(179, 'day')

  const checkpointEntries = entries.value.map(e => ({
    countryCode: e.countryCode,
    countryName: e.countryName,
    entryDate: e.entryDate,
  }))

  const spans = calculateCheckpointSpans(checkpointEntries, windowStart, today)

  let schengenDays = 0
  const perCountry: Record<string, { countryName: string, days: number }> = {}

  for (const span of spans) {
    if (!schengenSet.has(span.entry.countryCode)) continue
    schengenDays += span.days
    const existing = perCountry[span.entry.countryCode]
    if (existing) {
      existing.days += span.days
    } else {
      perCountry[span.entry.countryCode] = {
        countryName: span.entry.countryName,
        days: span.days,
      }
    }
  }

  const daysRemaining = Math.max(0, 90 - schengenDays)
  const overStay = schengenDays > 90 ? schengenDays - 90 : 0

  const breakdown = Object.entries(perCountry)
    .map(([code, data]) => ({ code, ...data }))
    .sort((a, b) => b.days - a.days)

  return {
    schengenDays,
    daysRemaining,
    overStay,
    windowStart: windowStart.format('YYYY-MM-DD'),
    windowEnd: today.format('YYYY-MM-DD'),
    breakdown,
  }
})
</script>

<template>
  <div>
    <UContainer class="py-6 sm:py-8">
      <!-- Desktop: Full-width entry form -->
      <div class="hidden lg:block mb-6">
        <EntriesEntryForm />
      </div>

      <!-- Analysis grid -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <!-- 90/180 Result -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-shield"
                class="size-5 text-primary"
              />
              <h1 class="font-semibold">
                {{ $t('schengenPage.h1') }}
              </h1>
            </div>
          </template>

          <template v-if="result">
            <div class="text-center py-4 mb-6">
              <div
                class="text-6xl font-bold mb-2"
                :class="result.overStay > 0 ? 'text-error' : 'text-primary'"
              >
                {{ result.overStay > 0 ? `-${result.overStay}` : result.daysRemaining }}
              </div>
              <div class="text-lg text-muted">
                {{ result.overStay > 0 ? $t('schengenPage.daysOverstayed') : $t('schengenPage.daysRemaining') }}
              </div>
              <div class="text-sm text-muted mt-2">
                {{ $t('schengenPage.daysUsed', { days: result.schengenDays }) }}
              </div>
              <div class="text-xs text-muted">
                {{ $t('schengenPage.window', { from: result.windowStart, to: result.windowEnd }) }}
              </div>
            </div>

            <!-- Per-country breakdown -->
            <div
              v-if="result.breakdown.length > 0"
              class="space-y-2"
            >
              <div
                v-for="item in result.breakdown"
                :key="item.code"
                class="flex items-center gap-3 px-3 py-2 rounded-lg bg-elevated"
              >
                <UIcon
                  :name="`i-circle-flags-${item.code.toLowerCase()}`"
                  class="size-5 shrink-0"
                />
                <span class="flex-1 text-sm">{{ item.countryName }}</span>
                <span class="font-semibold text-sm tabular-nums">{{ item.days }}d</span>
              </div>
            </div>

            <p
              v-else
              class="text-muted text-center text-sm"
            >
              {{ $t('schengenPage.noSchengenDays') }}
            </p>
          </template>

          <div
            v-else
            class="text-center py-8"
          >
            <UIcon
              name="i-lucide-map-pin"
              class="size-10 text-muted mx-auto mb-3"
            />
            <p class="text-muted text-sm">
              {{ $t('schengenPage.addEntriesToSee') }}
            </p>
          </div>

          <template #footer>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
              <NuxtLinkLocale
                v-for="c in schengenCountries"
                :key="c.code"
                :to="`/countries/${c.code.toLowerCase()}`"
                class="flex items-center gap-1.5 text-xs text-muted hover:text-primary transition-colors"
              >
                <UIcon
                  :name="`i-circle-flags-${c.code.toLowerCase()}`"
                  class="size-3.5 shrink-0"
                />
                <span class="truncate">{{ c.name }}</span>
              </NuxtLinkLocale>
            </div>
          </template>
        </UCard>

        <!-- Entry list: Schengen entries normal, non-Schengen greyed out -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-history"
                class="size-5 text-primary"
              />
              <h2 class="font-semibold">
                {{ $t('dashboard.recentEntries') }}
              </h2>
            </div>
          </template>

          <EntriesEntryList
            :limit="10"
            :dim-filter="(entry) => !schengenSet.has(entry.countryCode)"
            show-view-all
          />
        </UCard>
      </div>

      <!-- Explainer: separated from the calculator with a divider, laid out
           as cards with iconified headings rather than wall-of-text prose,
           and a featured (wide) lede card for the rolling-window definition. -->
      <section class="mt-16 sm:mt-20 max-w-5xl mx-auto">
        <div class="border-t border-default pt-12 sm:pt-16">
          <div class="max-w-2xl mb-10">
            <p class="text-sm font-medium text-primary uppercase tracking-wider mb-2">
              {{ $t('schengenPage.cardTitle') }}
            </p>
            <h2 class="text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight">
              {{ $t('schengenPage.explainerHeading') }}
            </h2>
          </div>

          <div class="flex flex-col gap-4 mb-10">
            <UCard
              v-for="item in explainerItems"
              :key="item.key"
            >
              <div class="flex items-start gap-4">
                <div class="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <UIcon
                    :name="item.icon"
                    class="size-5"
                  />
                </div>
                <div class="flex-1 min-w-0">
                  <h3 class="font-semibold text-base sm:text-lg mb-2 leading-tight">
                    {{ item.heading }}
                  </h3>
                  <p class="text-muted text-sm sm:text-base leading-relaxed">
                    {{ item.body }}
                  </p>
                </div>
              </div>
            </UCard>
          </div>

          <UCard class="mb-8">
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon
                  name="i-lucide-book-open"
                  class="size-5 text-primary"
                />
                <h3 class="font-semibold">
                  {{ $t('schengenPage.relatedReadingHeading') }}
                </h3>
              </div>
            </template>
            <div class="grid sm:grid-cols-3 gap-2">
              <NuxtLink
                v-for="link in relatedLinks"
                :key="link.to"
                :to="link.to"
                class="flex items-center gap-3 px-4 py-3 rounded-lg border border-default bg-elevated hover:bg-accented transition-colors"
              >
                <UIcon
                  :name="link.icon"
                  class="size-5 shrink-0 text-muted"
                />
                <span class="text-sm font-medium truncate">{{ link.label }}</span>
              </NuxtLink>
            </div>
          </UCard>

          <UAlert
            color="neutral"
            variant="subtle"
            icon="i-lucide-info"
            :title="$t('schengenPage.notTaxAdviceTitle')"
            :description="$t('schengenPage.notTaxAdviceBody')"
          />
        </div>
      </section>
    </UContainer>
  </div>
</template>
