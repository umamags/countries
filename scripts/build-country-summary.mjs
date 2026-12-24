// Builds public/json/countries-summary.json: one flat row per country with the
// fields shown on the Country List tab. Reads the per-country files that
// pdf_to_json.py produced, so the list page does not have to download ~8 MB of
// profiles just to render a table.
//
// Run with: node scripts/build-country-summary.mjs   (also runs before `npm run build`)

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const jsonDir = join(root, 'public', 'json')

// "48,000,000" -> 48000000. Anything that is not a plain number (e.g. the
// Antarctica "1,000 to 5,000 (seasonal, varies)") becomes null; the raw text is kept.
function parseNumber(text) {
  if (typeof text === 'number') return Number.isFinite(text) ? text : null
  if (typeof text !== 'string') return null
  const cleaned = text.trim().replace(/,/g, '')
  return /^-?\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : null
}

// The most recent economics year that actually has a GDP figure.
function latestGdp(economics) {
  let best = null
  for (const entry of economics || []) {
    if (entry.gdp_usd_billion === null || entry.gdp_usd_billion === undefined) continue
    if (!best || entry.year > best.year) best = entry
  }
  return best ? { year: best.year, usd: best.gdp_usd_billion * 1e9 } : null
}

// Prefer the live spot value (dated) when the profile has one, otherwise the
// last annual average that has a number.
function latestRate(history) {
  const rates = history?.rates || []
  const last = rates[rates.length - 1]
  if (last?.latest_value !== null && last?.latest_value !== undefined) {
    return { value: last.latest_value, date: last.latest_date || String(last.year) }
  }
  for (let i = rates.length - 1; i >= 0; i--) {
    const r = rates[i]
    if (r.exchange_rate_usd !== null && r.exchange_rate_usd !== undefined) {
      return { value: r.exchange_rate_usd, date: String(r.year) }
    }
  }
  return null
}

const index = JSON.parse(readFileSync(join(jsonDir, 'index.json'), 'utf8'))
const rows = []

for (const continent of index.continents) {
  const folder = continent.name
  for (const country of continent.countries) {
    const path = join(jsonDir, folder, `${country.slug}.json`)
    let d
    try {
      if (!statSync(path).isFile()) continue
      d = JSON.parse(readFileSync(path, 'utf8'))
    } catch {
      console.warn(`skip: missing ${folder}/${country.slug}.json`)
      continue
    }
    const gdp = latestGdp(d.economics)
    const rate = latestRate(d.currency_history)
    const population = parseNumber(d.population)
    // GDP per head: latest GDP (USD) divided by the profile's current population.
    const gdpPerCapita = gdp && population ? gdp.usd / population : null
    // People per square kilometre: population divided by area (km²).
    const area = parseNumber(d.area)
    const populationDensity = population !== null && area ? population / area : null
    const code = d.currency_history?.code || null
    rows.push({
      name: country.name,
      slug: country.slug,
      continent: continent.name,
      continentSlug: continent.slug,
      population,
      populationText: d.population ?? null,
      area,
      populationDensity,
      gdp: gdp ? gdp.usd : null,
      gdpYear: gdp ? gdp.year : null,
      gdpPerCapita,
      headOfState: d.head_of_state ?? null,
      currency: d.currency ?? null,
      currencyCode: code,
      rate: rate ? rate.value : null,
      rateDate: rate ? rate.date : null,
      rateUnit: code ? `${code} per USD` : null,
    })
  }
}

rows.sort((a, b) => a.name.localeCompare(b.name))
writeFileSync(join(jsonDir, 'countries-summary.json'), JSON.stringify({ countries: rows }))
console.log(`wrote ${rows.length} countries to public/json/countries-summary.json`)
