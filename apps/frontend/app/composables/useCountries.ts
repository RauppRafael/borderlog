import countries from 'i18n-iso-countries'
import enLocale from 'i18n-iso-countries/langs/en.json'
import esLocale from 'i18n-iso-countries/langs/es.json'
import ptLocale from 'i18n-iso-countries/langs/pt.json'
import frLocale from 'i18n-iso-countries/langs/fr.json'
import deLocale from 'i18n-iso-countries/langs/de.json'
import itLocale from 'i18n-iso-countries/langs/it.json'
import ruLocale from 'i18n-iso-countries/langs/ru.json'
import zhLocale from 'i18n-iso-countries/langs/zh.json'
import jaLocale from 'i18n-iso-countries/langs/ja.json'
import koLocale from 'i18n-iso-countries/langs/ko.json'
import arLocale from 'i18n-iso-countries/langs/ar.json'
import hiLocale from 'i18n-iso-countries/langs/hi.json'
import trLocale from 'i18n-iso-countries/langs/tr.json'
import nlLocale from 'i18n-iso-countries/langs/nl.json'
import plLocale from 'i18n-iso-countries/langs/pl.json'
import { countries as fallbackCountries, getFlagIcon as fallbackFlagIcon } from '~/data/countries'
import type { Country } from '~/data/countries'

let registered = false
function ensureRegistered() {
  if (registered) return
  countries.registerLocale(enLocale)
  countries.registerLocale(esLocale)
  countries.registerLocale(ptLocale)
  countries.registerLocale(frLocale)
  countries.registerLocale(deLocale)
  countries.registerLocale(itLocale)
  countries.registerLocale(ruLocale)
  countries.registerLocale(zhLocale)
  countries.registerLocale(jaLocale)
  countries.registerLocale(koLocale)
  countries.registerLocale(arLocale)
  countries.registerLocale(hiLocale)
  countries.registerLocale(trLocale)
  countries.registerLocale(nlLocale)
  countries.registerLocale(plLocale)
  registered = true
}

// Map app locale codes to i18n-iso-countries locale codes
function isoLocaleFor(appLocale: string): string {
  if (appLocale.startsWith('pt')) return 'pt'
  if (appLocale.startsWith('zh')) return 'zh'
  const base = appLocale.split('-')[0] ?? 'en'
  return base
}

export function useCountries() {
  ensureRegistered()
  const { locale } = useI18n()

  const localizedCountries = computed<Country[]>(() => {
    const isoLocale = isoLocaleFor(locale.value)
    return fallbackCountries
      .map((c) => {
        const localizedName = countries.getName(c.code, isoLocale, { select: 'official' })
        return {
          code: c.code,
          name: localizedName || c.name,
          flag: c.flag,
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name, locale.value))
  })

  function getName(code: string): string {
    const isoLocale = isoLocaleFor(locale.value)
    return countries.getName(code, isoLocale, { select: 'official' })
      || fallbackCountries.find(c => c.code === code.toUpperCase())?.name
      || code
  }

  function getCountryByCode(code: string): Country | null {
    const upper = code.toUpperCase()
    const fallback = fallbackCountries.find(c => c.code === upper)
    if (!fallback) return null
    return {
      code: fallback.code,
      name: getName(upper),
      flag: fallback.flag,
    }
  }

  return {
    countries: localizedCountries,
    getName,
    getCountryByCode,
    getFlagIcon: fallbackFlagIcon,
  }
}
