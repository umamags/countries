// Quick sanity check for src/utils/countryFilter.js (not part of the build).
import { filterRows, parseAmount } from '../src/utils/countryFilter.js'
const rows = [
  { name: 'Côte d\'Ivoire', continent: 'Africa', population: 30e6, area: 322463, gdp: 80e9, rate: 600, currency: 'CFA franc (XOF)', currencyCode: 'XOF' },
  { name: 'Germany', continent: 'Europe', population: 84e6, area: 357592, gdp: 4.6e12, rate: 0.92, currency: 'Euro (EUR)', currencyCode: 'EUR' },
  { name: 'France', continent: 'Europe', population: 68e6, area: 643801, gdp: 3e12, rate: 0.92, currency: 'Euro (EUR)', currencyCode: 'EUR' },
  { name: 'Iceland', continent: 'Europe', population: 0.4e6, area: 103000, gdp: null, rate: null, currency: 'Icelandic krona (ISK)', currencyCode: 'ISK' },
  { name: 'Antarctica', continent: 'Antarctica', population: null, area: null, gdp: null, rate: null, currency: null, currencyCode: null },
]
const names = (q) => filterRows(rows, q).rows.map((r) => r.name).join(', ') + (filterRows(rows, q).error ? `  [error: ${filterRows(rows, q).error}]` : '')
const cases = [
  ['population > 1M', 'Côte d\'Ivoire, Germany, France'],
  ['population >= 68M', 'Germany, France'],
  ['currency = EUR', 'Germany, France'],
  ['currency = euro', 'Germany, France'],
  ['currency : krona', 'Iceland'],
  ['eur', 'Germany, France, Iceland'],
  ['europe', 'Germany, France, Iceland'],
  ['cote', 'Côte d\'Ivoire'],
  ['fran', 'France'],
  ['country = france', 'France'],
  ['continent ~ afr', 'Côte d\'Ivoire'],
  ['gdp > 1T', 'Germany, France'],
  ['rate < 1', 'Germany, France'],
  ['area > 350,000 && currency = EUR', 'Germany, France'],
  ['population > 1M && europe', 'Germany, France'],
  ['population > 1 million', 'Côte d\'Ivoire, Germany, France'],
  ['population > banana', ' [error: ]'],
  ['foo = bar', ' [error: ]'],
]
let fail = 0
for (const [q, want] of cases) {
  const got = names(q)
  const ok = want.includes('[error') ? got.includes('[error') : got === want
  if (!ok) fail++
  console.log(ok ? 'ok  ' : 'FAIL', q.padEnd(34), '->', got)
}
console.log(parseAmount('1M'), parseAmount('2,500,000'), parseAmount('2.5bn'), parseAmount('xx'))
console.log(fail ? `${fail} failed` : 'all passed')
