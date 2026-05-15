import type { I18nOptions } from 'vue-i18n'

/**
 * vue-i18n configuration. The Nuxt @nuxtjs/i18n module owns locale
 * detection, route prefixes and lazy loading; vue-i18n owns runtime
 * lookup behaviour like fallback for missing keys.
 *
 * `fallbackLocale: 'en'` ensures a non-en locale missing a key renders the
 * English copy instead of the raw key path. Tests in
 * tests/i18n-coverage.test.ts enforce structural parity so this is a
 * safety net, not a primary translation strategy.
 *
 * Returning the options from a plain function is the same contract
 * @nuxtjs/i18n's `defineI18nConfig` helper produces — using `I18nOptions`
 * from `vue-i18n` directly avoids depending on the `#i18n` Nuxt alias,
 * which only resolves under the generated `.nuxt/tsconfig.json` and not
 * the user-level tsconfig the IDE reads.
 */
export default (): I18nOptions => ({
  legacy: false,
  fallbackLocale: 'en',
})
