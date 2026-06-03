// https://nuxt.com/docs/api/configuration/nuxt-config
const isCapacitor = process.env.CAPACITOR === 'true'

export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxt/content',
    '@nuxtjs/i18n',
    '@nuxtjs/sitemap',
    '@nuxtjs/robots',
    'nuxt-schema-org',
    'nuxt-gtag',
  ],

  ssr: !isCapacitor,

  devtools: {
    enabled: true,
  },

  app: {
    head: {
      titleTemplate: '%s | BorderLog',
      htmlAttrs: { lang: 'en' },
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
        {
          rel: 'alternate',
          type: 'text/markdown',
          href: '/llms.txt',
          title: 'BorderLog (LLM-friendly)',
        },
      ],
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#10b981' },
      ],
    },
  },

  css: ['~/assets/css/main.css'],

  site: {
    url: 'https://www.borderlog.com',
    name: 'BorderLog',
  },

  content: {
    database: {
      type: 'libsql',
      url: 'file:/tmp/content.db',
    },
  },

  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3333',
      googleClientId: process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID || '',
    },
  },

  compatibilityDate: '2025-01-15',

  vite: {
    optimizeDeps: {
      include: [
        '@vue/devtools-core',
        '@vue/devtools-kit',
        '@unhead/schema-org/vue',
        'dayjs',
        'dayjs/locale/en',
        'dayjs/locale/es',
        'dayjs/locale/pt-br',
        'dayjs/locale/fr',
        'dayjs/locale/de',
        'dayjs/locale/it',
        'dayjs/locale/ru',
        'dayjs/locale/zh-cn',
        'dayjs/locale/ja',
        'dayjs/locale/ko',
        'dayjs/locale/ar',
        'dayjs/locale/hi',
        'dayjs/locale/tr',
        'dayjs/locale/nl',
        'dayjs/locale/pl',
        '@internationalized/date',
        'zod',
        'i18n-iso-countries',
        '@tuyau/core/client',
      ],
    },
  },

  // vue-tsc transitively parses backend Lucid models (via @api-starter-kit/backend/data → #transformers → #models),
  // so the frontend tsconfig needs to understand Adonis decorators.
  typescript: {
    tsConfig: {
      compilerOptions: {
        experimentalDecorators: true,
        useDefineForClassFields: false,
      },
    },
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'always-multiline',
        braceStyle: '1tbs',
      },
    },
  },

  gtag: {
    id: 'G-3103T5TLBV',
    enabled: process.env.NODE_ENV !== 'development',
    // EU/UK visitors must opt in before GA loads (see useCookieConsent).
    // Manual init keeps GA from loading until useCookieConsent calls
    // initialize() on accept; non-EU visitors are auto-accepted on first load.
    initMode: 'manual',
  },

  i18n: {
    baseUrl: 'https://www.borderlog.com',
    strategy: 'prefix_except_default',
    defaultLocale: 'en',
    // Runtime missing-key fallback lives on vue-i18n's config, not on the
    // Nuxt module options. See i18n.config.ts for the setup.
    vueI18n: './i18n.config.ts',
    lazy: true,
    langDir: 'locales',
    bundle: {
      optimizeTranslationDirective: false,
    },
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'borderlog_locale',
      redirectOn: 'root',
      fallbackLocale: 'en',
    },
    locales: [
      { code: 'en', name: 'English', file: 'en.json', language: 'en-US', dir: 'ltr' },
      { code: 'es', name: 'Español', file: 'es.json', language: 'es-ES', dir: 'ltr' },
      {
        code: 'pt-BR',
        name: 'Português (Brasil)',
        file: 'pt-BR.json',
        language: 'pt-BR',
        dir: 'ltr',
      },
      { code: 'fr', name: 'Français', file: 'fr.json', language: 'fr-FR', dir: 'ltr' },
      { code: 'de', name: 'Deutsch', file: 'de.json', language: 'de-DE', dir: 'ltr' },
      { code: 'it', name: 'Italiano', file: 'it.json', language: 'it-IT', dir: 'ltr' },
      { code: 'ru', name: 'Русский', file: 'ru.json', language: 'ru-RU', dir: 'ltr' },
      { code: 'zh-CN', name: '简体中文', file: 'zh-CN.json', language: 'zh-CN', dir: 'ltr' },
      { code: 'ja', name: '日本語', file: 'ja.json', language: 'ja-JP', dir: 'ltr' },
      { code: 'ko', name: '한국어', file: 'ko.json', language: 'ko-KR', dir: 'ltr' },
      { code: 'ar', name: 'العربية', file: 'ar.json', language: 'ar-SA', dir: 'rtl' },
      { code: 'hi', name: 'हिन्दी', file: 'hi.json', language: 'hi-IN', dir: 'ltr' },
      { code: 'tr', name: 'Türkçe', file: 'tr.json', language: 'tr-TR', dir: 'ltr' },
      { code: 'nl', name: 'Nederlands', file: 'nl.json', language: 'nl-NL', dir: 'ltr' },
      { code: 'pl', name: 'Polski', file: 'pl.json', language: 'pl-PL', dir: 'ltr' },
    ],
  },

  robots: {
    disallow: [
      '/auth/login',
      '/auth/signup',
      '/auth/confirm-email',
      '/auth/forgot-password',
      '/auth/reset-password',
      '/account/settings',
      '/entries',
      '/dashboard',
    ],
    sitemap: 'https://www.borderlog.com/sitemap.xml',
  },

  schemaOrg: {
    identity: {
      type: 'Organization',
      name: 'BorderLog',
      url: 'https://www.borderlog.com',
      logo: '/og-image.png',
    },
  },

  sitemap: {
    sources: ['/api/__sitemap__/urls'],
    exclude: ['/auth/**', '/account/**', '/entries', '/dashboard'],
    autoLastmod: true,
  },
})
