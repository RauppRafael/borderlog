#!/usr/bin/env node
/**
 * Helper for managing structural changes across locale files.
 *
 * The i18n-coverage parity test requires every non-en locale to mirror the
 * key set of en.json. When adding a new key, leave it absent in non-en
 * locales — vue-i18n's `fallbackLocale: 'en'` then renders the English copy
 * at runtime, and the parity test fails loudly until a real translation
 * lands. Empty strings or English placeholders are worse: the test passes
 * but the UI ships untranslated.
 *
 * This script is only for the two operations that benefit from automation:
 *
 *   node scripts/sync-locale-keys.mjs --copy-en <key> [...]
 *     Copy the value from en.json into every non-en locale. Use only for
 *     tokens that are intentionally identical across languages (brand names,
 *     numeric labels, etc.). Skips keys that already exist.
 *
 *   node scripts/sync-locale-keys.mjs --remove <key> [...]
 *     Delete keys from EVERY locale (including en.json).
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const localesDir = join(here, '..', 'i18n', 'locales')

const args = process.argv.slice(2)
const flag = args[0]
let mode = null
if (flag === '--remove') mode = 'remove'
else if (flag === '--copy-en') mode = 'copy-en'

if (mode === null) {
  console.error('Usage:')
  console.error('  sync-locale-keys.mjs --copy-en <dotted.key> [...]   # copy en value into every locale')
  console.error('  sync-locale-keys.mjs --remove   <dotted.key> [...]   # delete from every locale')
  console.error('')
  console.error('To add a new translation key: add it to en.json only. Non-en locales')
  console.error('inherit the en value at runtime via vue-i18n fallback until translated.')
  process.exit(1)
}

const paths = args.slice(1)
if (paths.length === 0) {
  console.error('Provide at least one dotted key path.')
  process.exit(1)
}

function getAt(obj, parts) {
  let cursor = obj
  for (const part of parts) {
    if (cursor == null || typeof cursor !== 'object') return undefined
    cursor = cursor[part]
  }
  return cursor
}

function setAt(obj, parts, value) {
  let cursor = obj
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    if (cursor[part] == null || typeof cursor[part] !== 'object') cursor[part] = {}
    cursor = cursor[part]
  }
  cursor[parts[parts.length - 1]] = value
}

function deleteAt(obj, parts) {
  let cursor = obj
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    if (cursor == null || typeof cursor !== 'object') return false
    cursor = cursor[part]
  }
  const last = parts[parts.length - 1]
  if (cursor == null || typeof cursor !== 'object' || !(last in cursor)) return false
  delete cursor[last]
  return true
}

if (mode === 'remove') {
  const allLocaleFiles = readdirSync(localesDir).filter(f => f.endsWith('.json'))
  for (const file of allLocaleFiles) {
    const filePath = join(localesDir, file)
    const data = JSON.parse(readFileSync(filePath, 'utf8'))
    let touched = 0
    for (const path of paths) {
      if (deleteAt(data, path.split('.'))) touched++
    }
    if (touched > 0) {
      writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n')
      console.log(`${file}: removed ${touched} key(s)`)
    }
  }
  process.exit(0)
}

// copy-en
const en = JSON.parse(readFileSync(join(localesDir, 'en.json'), 'utf8'))
const localeFiles = readdirSync(localesDir).filter(f => f.endsWith('.json') && f !== 'en.json')

for (const file of localeFiles) {
  const filePath = join(localesDir, file)
  const data = JSON.parse(readFileSync(filePath, 'utf8'))
  let touched = 0
  for (const path of paths) {
    const parts = path.split('.')
    if (getAt(data, parts) !== undefined) continue
    const enValue = getAt(en, parts)
    if (enValue === undefined) {
      console.error(`Skip ${file}: key ${path} not present in en.json`)
      continue
    }
    setAt(data, parts, enValue)
    touched++
  }
  if (touched > 0) {
    writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n')
    console.log(`${file}: added ${touched} key(s)`)
  }
}
