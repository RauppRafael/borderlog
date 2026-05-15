import { test } from '@japa/runner'
import { readFile, readdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const cityFileSchema = z.object({
  cities: z.array(z.string()).min(1),
  popular: z.array(z.string()).min(1),
})

const TEST_DIR = dirname(fileURLToPath(import.meta.url))
const BACKEND_ROOT = join(TEST_DIR, '..', '..')
const CITIES_DIR = join(BACKEND_ROOT, 'app', 'data', 'cities')
const FRONTEND_COUNTRIES = join(BACKEND_ROOT, '..', 'frontend', 'app', 'data', 'countries.ts')

async function getFrontendCountryCodes(): Promise<string[]> {
  const source = await readFile(FRONTEND_COUNTRIES, 'utf-8')
  const codes = [...source.matchAll(/code:\s*'([A-Z]{2})'/g)].map((m) => m[1])
  return codes
}

async function getBackendCountryCodes(): Promise<string[]> {
  const files = await readdir(CITIES_DIR)
  return files.filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''))
}

test.group('Cities data coverage', () => {
  test('every frontend country has a non-empty cities file', async ({ assert }) => {
    const countryCodes = await getFrontendCountryCodes()
    assert.isAbove(countryCodes.length, 0, 'frontend countries list should not be empty')

    const missing: string[] = []
    const empty: string[] = []

    for (const code of countryCodes) {
      try {
        const raw = await readFile(join(CITIES_DIR, `${code}.json`), 'utf-8')
        const result = cityFileSchema.safeParse(JSON.parse(raw))
        if (!result.success) {
          empty.push(code)
        }
      } catch (error: unknown) {
        if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
          missing.push(code)
        } else {
          throw error
        }
      }
    }

    assert.deepEqual(
      missing,
      [],
      `Missing city files for: ${missing.join(', ')}. ` +
        `Add them to MANUAL_FALLBACKS in scripts/generate_cities.mjs and re-run the script.`
    )
    assert.deepEqual(empty, [], `Empty city files for: ${empty.join(', ')}.`)
  })

  test('no orphan city files without a matching frontend country', async ({ assert }) => {
    const frontendCodes = new Set(await getFrontendCountryCodes())
    const backendCodes = await getBackendCountryCodes()

    const orphans = backendCodes.filter((code) => !frontendCodes.has(code))
    assert.deepEqual(
      orphans,
      [],
      `City files exist for countries not listed in the frontend: ${orphans.join(', ')}.`
    )
  })
})
