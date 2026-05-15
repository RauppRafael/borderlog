import { describe, it, expect } from 'vitest'
// All locale imports are namespaced so they can't shadow vitest globals.
// (Renaming `it` for Italian once cost an afternoon — keeping the prefix
// makes the next entry unambiguous.)
import en from '../i18n/locales/en.json'
import esES from '../i18n/locales/es.json'
import ptBR from '../i18n/locales/pt-BR.json'
import frFR from '../i18n/locales/fr.json'
import deDE from '../i18n/locales/de.json'
import itIT from '../i18n/locales/it.json'
import ruRU from '../i18n/locales/ru.json'
import zhCN from '../i18n/locales/zh-CN.json'
import jaJP from '../i18n/locales/ja.json'
import koKR from '../i18n/locales/ko.json'
import arSA from '../i18n/locales/ar.json'
import hiIN from '../i18n/locales/hi.json'
import trTR from '../i18n/locales/tr.json'
import nlNL from '../i18n/locales/nl.json'
import plPL from '../i18n/locales/pl.json'

const otherLocales: ReadonlyArray<[string, unknown]> = [
  ['es', esES],
  ['pt-BR', ptBR],
  ['fr', frFR],
  ['de', deDE],
  ['it', itIT],
  ['ru', ruRU],
  ['zh-CN', zhCN],
  ['ja', jaJP],
  ['ko', koKR],
  ['ar', arSA],
  ['hi', hiIN],
  ['tr', trTR],
  ['nl', nlNL],
  ['pl', plPL],
]

function flatKeys(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return []
  const keys: string[] = []
  for (const [name, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${name}` : name
    if (child !== null && typeof child === 'object' && !Array.isArray(child)) {
      keys.push(...flatKeys(child, path))
    } else {
      keys.push(path)
    }
  }
  return keys
}

const enKeys = new Set(flatKeys(en))

describe('i18n key parity with en.json', () => {
  it.each(otherLocales)('%s has every key present in en.json', (code, messages) => {
    const keys = new Set(flatKeys(messages))
    const missing = [...enKeys].filter(key => !keys.has(key))
    expect(missing, `${code}.json is missing ${missing.length} key(s)`).toEqual([])
  })

  it.each(otherLocales)('%s has no keys absent from en.json', (code, messages) => {
    const keys = new Set(flatKeys(messages))
    const extra = [...keys].filter(key => !enKeys.has(key))
    expect(extra, `${code}.json has ${extra.length} key(s) not in en.json`).toEqual([])
  })
})
