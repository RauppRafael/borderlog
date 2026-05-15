import dayjs from 'dayjs'
// Static imports for all 15 supported dayjs locales
import 'dayjs/locale/en'
import 'dayjs/locale/es'
import 'dayjs/locale/pt-br'
import 'dayjs/locale/fr'
import 'dayjs/locale/de'
import 'dayjs/locale/it'
import 'dayjs/locale/ru'
import 'dayjs/locale/zh-cn'
import 'dayjs/locale/ja'
import 'dayjs/locale/ko'
import 'dayjs/locale/ar'
import 'dayjs/locale/hi'
import 'dayjs/locale/tr'
import 'dayjs/locale/nl'
import 'dayjs/locale/pl'

export default defineNuxtPlugin((nuxtApp) => {
  // Access i18n via nuxtApp — useI18n() can't be called in a plugin's setup
  // because the i18n composable requires a Vue component context.
  const i18n = nuxtApp.$i18n as { locale: { value: string } } | undefined
  if (!i18n) return

  dayjs.locale(i18n.locale.value.toLowerCase())

  watch(
    () => i18n.locale.value,
    (l) => {
      dayjs.locale(l.toLowerCase())
    },
  )
})
