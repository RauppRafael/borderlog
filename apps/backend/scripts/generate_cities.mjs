/**
 * One-time script to generate per-country city JSON files.
 *
 * Usage: node scripts/generate_cities.mjs
 *
 * Pulls cities from `country-state-city` (called per-country via
 * `City.getCitiesOfCountry`) and writes one file per ISO country code into
 * `app/data/cities/{CODE}.json`. Each file contains an object with:
 *   - `cities`: full alphabetical list of city names
 *   - `popular`: top ~10 cities by population (from `all-the-cities`)
 *
 * The popular list lets the picker show a short list of well-known cities
 * immediately on click while still allowing search across the full list once
 * the user starts typing.
 *
 * Both packages are devDependencies used only for generation — the runtime
 * server only reads the generated JSON files.
 *
 * Some countries/territories are missing from the dataset (city-states,
 * SARs, occupied territories). Those are filled in from MANUAL_FALLBACKS so
 * every country we surface in the frontend has at least one entry.
 */
import { Country, City } from 'country-state-city'
import allCities from 'all-the-cities'
import { mkdirSync, writeFileSync, existsSync, readdirSync, unlinkSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const POPULAR_COUNT = 10

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(__dirname, '..', 'app', 'data', 'cities')

/**
 * Cities for countries that exist in country-state-city but ship with zero
 * entries (city-states, SARs, micro-territories). Hand-curated.
 */
const MANUAL_FALLBACKS = {
  MC: [
    'Monaco',
    'Monte Carlo',
    'La Condamine',
    'Fontvieille',
    'Moneghetti',
    'Larvotto',
    'La Rousse',
    'Saint Roman',
    'Les Moneghetti',
    'Jardin Exotique',
  ],
  VA: ['Vatican City'],
  HK: [
    'Central',
    'Kowloon',
    'Tsim Sha Tsui',
    'Mong Kok',
    'Causeway Bay',
    'Wan Chai',
    'Sheung Wan',
    'Admiralty',
    'North Point',
    'Quarry Bay',
    'Sha Tin',
    'Tai Po',
    'Tuen Mun',
    'Yuen Long',
    'Sai Kung',
    'Tsuen Wan',
    'Kwai Chung',
    'Tseung Kwan O',
    'Tin Shui Wai',
    'Sham Shui Po',
    'Aberdeen',
    'Stanley',
    'Repulse Bay',
    'Discovery Bay',
    'Lantau Island',
    'Cheung Chau',
    'Lamma Island',
    'Peng Chau',
    'Kennedy Town',
    'Happy Valley',
    'Mid-Levels',
    'The Peak',
    'Pok Fu Lam',
    'Ma On Shan',
    'Fanling',
    'Sheung Shui',
    'Tai Wai',
    'Hung Hom',
    'Ho Man Tin',
    'Kwun Tong',
    'Lai Chi Kok',
    'Cheung Sha Wan',
    'Yau Ma Tei',
    'Jordan',
    'Tai Hang',
  ],
  MO: [
    'Macau',
    'Taipa',
    'Coloane',
    'Cotai',
    'Sé',
    'São Lázaro',
    'São Lourenço',
    'Santo António',
    'Nossa Senhora de Fátima',
    'Ilha Verde',
  ],
  PS: [
    'Gaza',
    'Khan Yunis',
    'Rafah',
    'Deir al-Balah',
    'Beit Lahia',
    'Jabalia',
    'Beit Hanoun',
    'East Jerusalem',
    'Hebron',
    'Nablus',
    'Bethlehem',
    'Ramallah',
    'Jenin',
    'Tulkarm',
    'Qalqilya',
    'Jericho',
    'Beit Jala',
    'Beit Sahour',
    'Al-Bireh',
    'Salfit',
    'Tubas',
    'Yatta',
    'Halhul',
    'Dura',
    'Idhna',
    'Surif',
    'Bani Naim',
    'As-Samu',
  ],
  MH: [
    'Majuro',
    'Ebeye',
    'Arno',
    'Jaluit',
    'Wotje',
    'Mili',
    'Namdrik',
    'Ailinglaplap',
    'Kwajalein',
    'Likiep',
    'Maloelap',
    'Ujae',
    'Lae',
    'Aur',
    'Enewetak',
    'Bikini',
    'Rongelap',
    'Utirik',
    'Mejit',
    'Ebon',
    'Kili',
    'Lib',
    'Jabat',
    'Ailuk',
  ],
  PR: [
    'San Juan',
    'Bayamón',
    'Carolina',
    'Ponce',
    'Caguas',
    'Guaynabo',
    'Mayagüez',
    'Trujillo Alto',
    'Arecibo',
    'Toa Baja',
    'Vega Baja',
    'Toa Alta',
    'Aguadilla',
    'Humacao',
    'Manatí',
    'Yauco',
    'Cayey',
    'Cidra',
    'Coamo',
    'Fajardo',
    'Guayama',
    'Hatillo',
    'Isabela',
    'Juana Díaz',
    'Río Grande',
    'Vega Alta',
    'Aguada',
    'Aguas Buenas',
    'Aibonito',
    'Añasco',
    'Arroyo',
    'Barceloneta',
    'Barranquitas',
    'Cabo Rojo',
    'Camuy',
    'Canóvanas',
    'Cataño',
    'Ceiba',
    'Ciales',
    'Comerío',
    'Corozal',
    'Culebra',
    'Dorado',
    'Guánica',
    'Guayanilla',
    'Gurabo',
    'Hormigueros',
    'Jayuya',
    'Juncos',
    'Lajas',
    'Lares',
    'Las Marías',
    'Las Piedras',
    'Loíza',
    'Luquillo',
    'Maricao',
    'Maunabo',
    'Moca',
    'Morovis',
    'Naguabo',
    'Naranjito',
    'Orocovis',
    'Patillas',
    'Peñuelas',
    'Quebradillas',
    'Rincón',
    'Sabana Grande',
    'Salinas',
    'San Germán',
    'San Lorenzo',
    'San Sebastián',
    'Santa Isabel',
    'Utuado',
    'Vieques',
    'Villalba',
    'Yabucoa',
  ],
}

mkdirSync(OUT_DIR, { recursive: true })

// Clean previous output so renamed/removed countries don't linger.
for (const file of readdirSync(OUT_DIR)) {
  if (file.endsWith('.json')) {
    unlinkSync(join(OUT_DIR, file))
  }
}

// Pre-bucket all-the-cities by country code so we don't filter the 138k-row
// array once per country.
const popularByCountry = new Map()
for (const city of allCities) {
  const code = city.country
  if (!code) continue
  let bucket = popularByCountry.get(code)
  if (!bucket) {
    bucket = []
    popularByCountry.set(code, bucket)
  }
  bucket.push(city)
}

function pickPopularNames(code, allNamesSet) {
  const bucket = popularByCountry.get(code)
  if (!bucket) return []

  // Sort by population descending, then walk down the list picking unique
  // names that exist in the country-state-city list so the popular entries
  // always match a row in the full list.
  const sorted = bucket.slice().sort((a, b) => (b.population || 0) - (a.population || 0))
  const picked = []
  const seen = new Set()
  for (const city of sorted) {
    if (picked.length >= POPULAR_COUNT) break
    const name = city.name.trim()
    if (!name || seen.has(name)) continue
    if (!allNamesSet.has(name)) continue
    seen.add(name)
    picked.push(name)
  }
  return picked
}

const countries = Country.getAllCountries()
let totalCities = 0
let totalPopular = 0
let countriesWritten = 0
const summary = []

for (const country of countries) {
  const code = country.isoCode.toUpperCase()
  const raw = City.getCitiesOfCountry(code) ?? []

  // Use raw names from getCitiesOfCountry directly. We don't dedupe even if
  // the same name appears in multiple states/regions of the country, since
  // they may be genuinely distinct places.
  const names = raw
    .map((c) => c.name.trim())
    .filter((name) => name.length > 0)
    .sort((a, b) => a.localeCompare(b))

  // Fall back to manual data when the dataset has nothing for this country.
  const finalNames = names.length > 0 ? names : MANUAL_FALLBACKS[code] || []

  if (finalNames.length === 0) continue

  const allNamesSet = new Set(finalNames)
  let popular = pickPopularNames(code, allNamesSet)
  // For tiny lists (e.g. Vatican City), or when no population data exists for
  // the country, fall back to the first N cities so the picker still has
  // something to show on click.
  if (popular.length === 0) {
    popular = finalNames.slice(0, Math.min(POPULAR_COUNT, finalNames.length))
  }

  writeFileSync(
    join(OUT_DIR, `${code}.json`),
    JSON.stringify({ cities: finalNames, popular }) + '\n'
  )

  totalCities += finalNames.length
  totalPopular += popular.length
  countriesWritten++
  summary.push({ code, name: country.name, cities: finalNames.length, popular: popular.length })
}

summary.sort((a, b) => b.cities - a.cities)

console.log(
  `Wrote ${countriesWritten} country files (${totalCities} cities total, ${totalPopular} popular)`
)
console.log('\nTop 10 countries by city count:')
for (const row of summary.slice(0, 10)) {
  console.log(`  ${row.code} ${row.name}: ${row.cities} (popular: ${row.popular})`)
}
console.log('\nBottom 10 countries by city count:')
for (const row of summary.slice(-10)) {
  console.log(`  ${row.code} ${row.name}: ${row.cities} (popular: ${row.popular})`)
}
