<script setup lang="ts">
import { today, getLocalTimeZone } from '@internationalized/date'
import type { DateValue } from 'reka-ui'
import type { Country } from '~/data/countries'
import type { Entry } from '~/composables/useEntries'
import { dateValueToString } from '~/utils/date'

const { t, tm, rt } = useI18n()
const localePath = useLocalePath()
const router = useRouter()
const { init } = useAuth()
const { entries, createEntry } = useEntries()
const hasEntries = computed(() => entries.value.length > 0)

useSeoMeta({
  title: () => t('seo.homeTitle'),
  description: () => t('seo.homeDescription'),
  ogTitle: () => `${t('seo.homeTitle')} | BorderLog`,
  ogDescription: () => t('seo.homeDescription'),
})

const faqItems = computed(() => tm('landing.faq') as Array<{ q: string, a: string }>)

useSchemaOrg([
  defineWebPage({
    name: () => t('seo.homeTitle'),
    description: () => t('seo.homeDescription'),
  }),
  defineSoftwareApp({
    name: 'BorderLog',
    applicationCategory: 'TravelApplication',
    operatingSystem: 'Web, iOS, Android',
    offers: {
      '@type': 'Offer',
      'price': '0',
      'priceCurrency': 'USD',
    },
  }),
  {
    '@type': 'FAQPage',
    'mainEntity': computed(() =>
      faqItems.value.map(item => ({
        '@type': 'Question',
        'name': rt(item.q),
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': rt(item.a),
        },
      })),
    ),
  },
])

onMounted(async () => {
  await init()
})

const { target: problemRef } = useScrollReveal()
const { target: howItWorksRef } = useScrollReveal()
const { target: spreadsheetRef } = useScrollReveal()
const { target: ctaRef } = useScrollReveal()
const { target: faqRef } = useScrollReveal()

// CTA navigates to /dashboard with a query param so the dashboard knows to
// auto-open the slide-up entry panel on mobile. Using a route object on the
// button's `to` prop instead of an @click handler is the conventional Nuxt UI
// pattern and works reliably with NuxtLink.
const ctaTo = computed(() => ({
  path: localePath('/dashboard'),
  query: { addEntry: '1' },
}))

const selectedCountry = ref<Country | null>(null)
const city = ref<string | null>(null)
const entryDate = shallowRef<DateValue>(today(getLocalTimeZone()))
const loading = ref(false)
const error = ref<string | null>(null)

const conflictEntry = ref<Entry | null>(null)
const showReplaceModal = ref(false)

async function handleSubmit() {
  if (!selectedCountry.value) {
    error.value = t('form.selectACountry')
    return
  }

  if (!entryDate.value) {
    error.value = t('form.selectADate')
    return
  }

  error.value = null

  const target = dateValueToString(entryDate.value)
  const existing = entries.value.find(entry => entry.entryDate === target) ?? null
  if (existing) {
    conflictEntry.value = existing
    showReplaceModal.value = true
    return
  }

  await performSubmit()
}

async function performSubmit() {
  if (!selectedCountry.value || !entryDate.value) return

  loading.value = true
  try {
    await createEntry({
      countryCode: selectedCountry.value.code,
      countryName: selectedCountry.value.name,
      city: city.value,
      entryDate: dateValueToString(entryDate.value),
    })

    router.push(localePath('/dashboard'))
  } catch (submitError: unknown) {
    error.value = extractErrorMessage(submitError, t('errors.saveEntryFailed'))
  } finally {
    loading.value = false
  }
}

function onConfirmReplace() {
  showReplaceModal.value = false
  void performSubmit()
}

function onCancelReplace() {
  showReplaceModal.value = false
  conflictEntry.value = null
}
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="relative overflow-hidden py-12 sm:py-16 lg:py-24">
      <!-- Decorative globe silhouette -->
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-[0.04] dark:opacity-[0.06]">
        <UIcon
          name="i-lucide-globe"
          class="size-[40rem] text-primary"
        />
      </div>

      <UContainer class="relative">
        <div class="lg:grid lg:grid-cols-2 lg:gap-x-12 lg:gap-y-8 flex flex-col gap-8">
          <!-- Headline (mobile: 1, desktop: top-left) -->
          <div class="order-1 lg:col-start-1 lg:row-start-1 lg:self-end">
            <h1 class="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.05] tracking-tight mb-4">
              {{ $t('landing.heroTitle') }}
            </h1>
            <p class="text-base sm:text-lg lg:text-xl text-muted max-w-xl">
              {{ $t('landing.heroSubhead') }}
            </p>
          </div>

          <!-- Product preview (mobile: 2, desktop: right column spanning both rows) -->
          <div class="order-2 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-center">
            <LandingProductPreview />
          </div>

          <!-- Form (mobile: 3, desktop: bottom-left) -->
          <div class="order-3 lg:col-start-1 lg:row-start-2 lg:self-start">
            <UCard>
              <form @submit.prevent="handleSubmit">
                <div class="space-y-4">
                  <UFormField
                    :label="$t('landing.heroFormPrompt')"
                    required
                  >
                    <PickersCountryPicker
                      v-model="selectedCountry"
                      :placeholder="$t('form.selectCountry')"
                    />
                  </UFormField>

                  <UFormField :label="$t('form.cityOptional')">
                    <PickersCityPicker
                      v-model="city"
                      :country-code="selectedCountry?.code"
                      class="w-full"
                    />
                  </UFormField>

                  <UFormField
                    :label="$t('form.date')"
                    required
                  >
                    <PickersDatePicker v-model="entryDate" />
                  </UFormField>

                  <UButton
                    type="submit"
                    :loading="loading"
                    icon="i-lucide-check"
                    size="xl"
                    block
                    class="mt-2"
                  >
                    {{ $t('landing.heroSubmit') }}
                  </UButton>
                </div>

                <UAlert
                  v-if="error"
                  color="error"
                  variant="soft"
                  icon="i-lucide-alert-circle"
                  :title="error"
                  :close-button="{ icon: 'i-lucide-x', color: 'error', variant: 'link' }"
                  class="mt-4"
                  @close="error = null"
                />
              </form>

              <EntriesReplaceConfirmModal
                v-model:open="showReplaceModal"
                :existing="conflictEntry"
                @confirm="onConfirmReplace"
                @cancel="onCancelReplace"
              />
            </UCard>

            <p class="text-xs text-muted mt-3">
              <UIcon
                name="i-lucide-shield"
                class="size-3 inline-block align-text-bottom mr-1"
              />
              {{ $t('landing.privacyHint') }}
            </p>
          </div>
        </div>
      </UContainer>
    </section>

    <!-- The problem: giant 183 + asymmetric text -->
    <section
      ref="problemRef"
      class="py-16 sm:py-20 lg:py-28 bg-elevated"
    >
      <UContainer>
        <div class="grid lg:grid-cols-[auto_1fr] gap-8 lg:gap-16 items-center max-w-5xl mx-auto">
          <div class="text-center lg:text-right">
            <div class="text-[8rem] sm:text-[10rem] lg:text-[14rem] font-bold text-primary leading-[0.85] tracking-tighter">
              183
            </div>
          </div>

          <div>
            <h2 class="text-2xl sm:text-3xl lg:text-4xl font-bold mb-4 leading-tight">
              {{ $t('landing.problemHeading') }}
            </h2>
            <div class="space-y-4 text-base sm:text-lg text-muted leading-relaxed">
              <p>{{ $t('landing.problemBody1') }}</p>
              <p class="text-default font-medium">
                {{ $t('landing.problemBody2') }}
              </p>
            </div>
          </div>
        </div>
      </UContainer>
    </section>

    <!-- How it works: text on left, sample entries on right -->
    <section
      ref="howItWorksRef"
      class="py-16 sm:py-20 lg:py-24"
    >
      <UContainer>
        <div class="lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center flex flex-col gap-10 max-w-5xl mx-auto">
          <div class="order-1 lg:order-1">
            <div class="flex items-center gap-3 mb-6">
              <div class="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <UIcon
                  name="i-lucide-list-checks"
                  class="size-5"
                />
              </div>
              <h2 class="text-2xl sm:text-3xl lg:text-4xl font-bold">
                {{ $t('landing.howItWorksHeading') }}
              </h2>
            </div>
            <p class="text-base sm:text-lg text-muted leading-relaxed">
              {{ $t('landing.howItWorksBody') }}
            </p>
          </div>
          <div class="order-2 lg:order-2">
            <LandingSampleEntries />
          </div>
        </div>
      </UContainer>
    </section>

    <!-- Why not a spreadsheet: broken spreadsheet on left, text on right -->
    <section
      ref="spreadsheetRef"
      class="py-16 sm:py-20 lg:py-24 bg-elevated"
    >
      <UContainer>
        <div class="lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center flex flex-col gap-10 max-w-5xl mx-auto">
          <div class="order-2 lg:order-1">
            <LandingBrokenSpreadsheet />
          </div>
          <div class="order-1 lg:order-2">
            <div class="flex items-center gap-3 mb-6">
              <div class="size-10 rounded-lg bg-stone-200 dark:bg-stone-700 text-muted flex items-center justify-center">
                <UIcon
                  name="i-lucide-table-2"
                  class="size-5"
                />
              </div>
              <h2 class="text-2xl sm:text-3xl lg:text-4xl font-bold">
                {{ $t('landing.spreadsheetHeading') }}
              </h2>
            </div>
            <p class="text-base sm:text-lg text-muted leading-relaxed">
              {{ $t('landing.spreadsheetBody') }}
            </p>
          </div>
        </div>
      </UContainer>
    </section>

    <!-- CTA -->
    <section
      ref="ctaRef"
      class="py-20 sm:py-24 lg:py-28"
    >
      <UContainer>
        <div class="max-w-2xl mx-auto text-center">
          <h2 class="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 leading-tight tracking-tight">
            {{ hasEntries ? $t('landing.ctaHeadingReturning') : $t('landing.ctaHeading') }}
          </h2>
          <p class="text-base sm:text-lg lg:text-xl text-muted mb-8">
            {{ hasEntries ? $t('landing.ctaSubheadReturning') : $t('landing.ctaSubhead') }}
          </p>
          <UButton
            :to="hasEntries ? localePath('/dashboard') : ctaTo"
            size="xl"
            :icon="hasEntries ? 'i-lucide-layout-dashboard' : 'i-lucide-plus'"
          >
            {{ hasEntries ? $t('landing.ctaButtonReturning') : $t('landing.ctaButton') }}
          </UButton>
        </div>
      </UContainer>
    </section>

    <!-- FAQ -->
    <section
      ref="faqRef"
      class="py-16 sm:py-20 lg:py-24 bg-elevated"
    >
      <UContainer>
        <div class="max-w-2xl mx-auto">
          <div class="flex items-center justify-center gap-3 mb-8">
            <div class="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <UIcon
                name="i-lucide-help-circle"
                class="size-5"
              />
            </div>
            <h2 class="text-2xl sm:text-3xl lg:text-4xl font-bold">
              {{ $t('landing.faqHeading') }}
            </h2>
          </div>
          <div class="space-y-8">
            <div
              v-for="(item, idx) in faqItems"
              :key="idx"
            >
              <h3 class="font-semibold text-lg sm:text-xl mb-2">
                {{ rt(item.q) }}
              </h3>
              <p class="text-muted text-base sm:text-lg">
                {{ rt(item.a) }}
              </p>
            </div>
          </div>
        </div>
      </UContainer>
    </section>
  </div>
</template>
