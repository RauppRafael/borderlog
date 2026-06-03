<script setup lang="ts">
const { t, locale, locales } = useI18n()
const localeHead = useLocaleHead({ seo: true })
const localePath = useLocalePath()
const currentLocale = computed(() =>
  locales.value.find(l => l.code === locale.value),
)

const htmlDir = computed(() => currentLocale.value?.dir ?? 'ltr')
const ogLocale = computed(() =>
  (currentLocale.value?.language ?? 'en-US').replace('-', '_'),
)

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
  ogType: 'website',
  ogSiteName: 'BorderLog',
  ogImage: '/og-image.png',
  ogLocale,
  twitterCard: 'summary_large_image',
  twitterImage: '/og-image.png',
})

useSchemaOrg([
  defineWebSite({
    name: 'BorderLog',
    description: 'Travel day tracker for digital nomads.',
  }),
  defineOrganization({
    name: 'BorderLog',
    logo: '/og-image.png',
  }),
])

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

      <template #default>
        <nav class="hidden lg:flex items-center gap-1">
          <UButton
            :to="localePath('/dashboard')"
            icon="i-lucide-earth"
            color="neutral"
            variant="ghost"
          >
            {{ t('nav.dashboard') }}
          </UButton>
          <UButton
            :to="localePath('/schengen')"
            icon="i-lucide-shield"
            color="neutral"
            variant="ghost"
          >
            {{ t('nav.schengen') }}
          </UButton>
        </nav>
      </template>

      <template #right>
        <UColorModeButton />
        <LayoutInsightsBell />
        <LayoutLanguageSwitcher />
        <div class="hidden lg:block">
          <LayoutUserMenu />
        </div>
      </template>
    </UHeader>

    <UMain class="!min-h-0">
      <div class="pb-16 lg:pb-0">
        <NuxtPage />
      </div>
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
            class="flex items-center hover:text-default transition-colors"
          >
            <UIcon
              name="i-simple-icons-github"
              class="size-4"
            />
          </a>
        </nav>
      </template>
    </UFooter>

    <!-- Mobile bottom navigation -->
    <LayoutBottomBar />

    <LayoutCookieConsent />
  </UApp>
</template>
