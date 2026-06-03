<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const { t, locale, locales } = useI18n()
const localeHead = useLocaleHead({ seo: true })
const localePath = useLocalePath()
const route = useRoute()
const { init } = useAuth()
const { fetchEntries } = useEntries()

const currentLocale = computed(() => locales.value.find(l => l.code === locale.value))
const htmlDir = computed(() => currentLocale.value?.dir ?? 'ltr')
const ogLocale = computed(() => (currentLocale.value?.language ?? 'en-US').replace('-', '_'))

const is404 = computed(() => props.error.statusCode === 404)
// Strip the optional locale prefix (`/es/...`, `/pt-BR/...`) so the country
// branch fires regardless of which locale the visitor is on.
const isCountryRoute = computed(() => {
  const prefixes = locales.value.map(l => `/${l.code}/`)
  let path = route.path
  for (const prefix of prefixes) {
    if (path.startsWith(prefix)) {
      path = path.slice(prefix.length - 1)
      break
    }
  }
  return path.startsWith('/countries/')
})

const title = computed(() => {
  if (!is404.value) return t('errorPage.genericTitle')
  return isCountryRoute.value
    ? t('errorPage.countryNotFoundTitle')
    : t('errorPage.pageNotFoundTitle')
})
const description = computed(() => {
  if (!is404.value) return t('errorPage.genericDescription')
  return isCountryRoute.value
    ? t('errorPage.countryNotFoundDescription')
    : t('errorPage.pageNotFoundDescription')
})

useHead(() => ({
  htmlAttrs: {
    ...(localeHead.value.htmlAttrs ?? {}),
    lang: locale.value,
    dir: htmlDir.value,
  },
  link: [...(localeHead.value.link ?? [])],
  meta: [...(localeHead.value.meta ?? [])],
}))

useSeoMeta({
  title,
  description,
  ogType: 'website',
  ogSiteName: 'BorderLog',
  ogImage: '/og-image.png',
  ogLocale,
  ogTitle: computed(() => `${title.value} | BorderLog`),
  ogDescription: description,
  twitterCard: 'summary_large_image',
  twitterImage: '/og-image.png',
  robots: 'noindex, follow',
})

onMounted(async () => {
  await init()
  await fetchEntries()
})

const currentYear = new Date().getFullYear()
</script>

<template>
  <UApp>
    <LayoutGuestBanner />

    <UHeader :toggle="false">
      <template #left>
        <NuxtLinkLocale
          to="/"
          class="flex items-center gap-2"
        >
          <UIcon
            name="i-lucide-globe"
            class="size-7 text-primary"
            aria-hidden="true"
          />
          <span class="font-bold text-lg">{{ t('app.name') }}</span>
        </NuxtLinkLocale>
      </template>

      <template #right>
        <UColorModeButton />
        <LayoutLanguageSwitcher />
      </template>
    </UHeader>

    <UMain class="!min-h-0">
      <UContainer class="py-12 sm:py-16 lg:py-20">
        <div class="max-w-3xl mx-auto">
          <div class="text-center mb-12">
            <p class="text-sm font-mono text-muted mb-3">
              {{ error.statusCode }}
            </p>
            <h1 class="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">
              {{ title }}
            </h1>
            <p class="text-lg text-muted mb-8 max-w-xl mx-auto">
              {{ description }}
            </p>
            <div class="flex flex-wrap items-center justify-center gap-3">
              <UButton
                :to="localePath('/countries')"
                icon="i-lucide-globe"
                size="lg"
              >
                {{ t('errorPage.browseCountries') }}
              </UButton>
              <UButton
                :to="localePath('/schengen')"
                icon="i-lucide-shield"
                color="neutral"
                variant="outline"
                size="lg"
              >
                {{ t('errorPage.openSchengen') }}
              </UButton>
            </div>
          </div>

          <div class="border-t border-default pt-12">
            <div class="mb-6 text-center">
              <h2 class="text-2xl font-bold mb-2">
                {{ t('errorPage.tryWidgetHeading') }}
              </h2>
              <p class="text-muted">
                {{ t('errorPage.tryWidgetBody') }}
              </p>
            </div>
            <EntriesEntryForm />
          </div>
        </div>
      </UContainer>
    </UMain>

    <USeparator class="hidden lg:block" />

    <UFooter class="hidden lg:block">
      <template #left>
        <p class="text-sm text-muted">
          {{ t('app.footer', { year: currentYear }) }}
        </p>
      </template>
      <template #right>
        <nav class="flex items-center gap-4 text-sm text-muted">
          <NuxtLinkLocale
            to="/blog"
            class="hover:text-default transition-colors"
          >
            {{ t('nav.blog') }}
          </NuxtLinkLocale>
          <NuxtLinkLocale
            to="/countries"
            class="hover:text-default transition-colors"
          >
            {{ t('nav.countries') }}
          </NuxtLinkLocale>
          <a
            href="mailto:hi@borderlog.com"
            class="hover:text-default transition-colors"
          >
            {{ t('nav.contact') }}
          </a>
          <NuxtLinkLocale
            to="/privacy"
            class="hover:text-default transition-colors"
          >
            {{ t('nav.privacy') }}
          </NuxtLinkLocale>
          <a
            href="https://github.com/RauppRafael/borderlog"
            target="_blank"
            rel="noopener"
            :aria-label="t('nav.github')"
            class="hover:text-default transition-colors"
          >
            <UIcon
              name="i-simple-icons-github"
              class="size-4"
            />
          </a>
        </nav>
      </template>
    </UFooter>

    <LayoutCookieConsent />
  </UApp>
</template>
