import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useJson } from '../data/useJson'
import { filterRows, FILTER_FIELDS } from '../utils/countryFilter'
import '../styles/CountryTable.css'

const COLUMNS = [
  { key: 'name', label: 'Country', type: 'text' },
  { key: 'continent', label: 'Continent', type: 'text' },
  { key: 'population', label: 'Population', type: 'number' },
  { key: 'area', label: 'Area (km²)', type: 'number' },
  { key: 'populationDensity', label: 'Density (per km²)', type: 'number' },
  { key: 'gdp', label: 'Latest GDP', type: 'number' },
  { key: 'gdpPerCapita', label: 'GDP per capita (USD)', type: 'number' },
  { key: 'rate', label: 'Latest rate (per USD)', type: 'number' },
  { key: 'headOfState', label: 'Head of state', type: 'text' },
]

function formatCount(value, fallbackText) {
  if (value === null || value === undefined) return fallbackText || '—'
  return value.toLocaleString()
}

function formatGdp(row) {
  if (row.gdp === null || row.gdp === undefined) return '—'
  const bn = row.gdp / 1e9
  const text = bn >= 1000 ? `${(bn / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 })} tn` : `${bn.toLocaleString(undefined, { maximumFractionDigits: 2 })} bn`
  return (
    <>
      ${text}
      <span className="country-gdp-year">{row.gdpYear}</span>
    </>
  )
}

function formatDensity(value) {
  if (value === null || value === undefined) return '—'
  if (value >= 100) return value.toLocaleString(undefined, { maximumFractionDigits: 0 })
  if (value >= 10) return value.toLocaleString(undefined, { maximumFractionDigits: 1 })
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

function formatRate(value) {
  if (value === null || value === undefined) return '—'
  if (value >= 1000) return value.toLocaleString(undefined, { maximumFractionDigits: 0 })
  if (value >= 100) return value.toLocaleString(undefined, { maximumFractionDigits: 1 })
  if (value >= 1) return value.toLocaleString(undefined, { maximumFractionDigits: 3 })
  return value.toLocaleString(undefined, { maximumFractionDigits: 4 })
}

// Sort by the column's natural order. Missing values always sort last, whichever way the column is sorted.
function compareRows(a, b, key, type, dir) {
  const va = sortValue(a, key)
  const vb = sortValue(b, key)
  const aMissing = va === null || va === undefined || va === ''
  const bMissing = vb === null || vb === undefined || vb === ''
  if (aMissing || bMissing) {
    if (aMissing && bMissing) return 0
    return aMissing ? 1 : -1
  }
  const result =
    type === 'number' ? va - vb : String(va).localeCompare(String(vb), undefined, { sensitivity: 'base', numeric: true })
  return dir === 'asc' ? result : -result
}

function sortValue(row, key) {
  if (key === 'currency') return row.currency
  return row[key]
}

function ariaSort(column, sort) {
  if (sort.key !== column.key) return 'none'
  return sort.dir === 'asc' ? 'ascending' : 'descending'
}

export default function CountryTable() {
  const { status, data, error } = useJson('json/countries-summary.json')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState({ key: 'name', type: 'text', dir: 'asc' })

  // Sequence numbers (#) are assigned here, over the full list, and only change when the
  // sort changes. Filtering afterwards just hides rows, so the numbers of visible rows can skip.
  const sequenced = useMemo(() => {
    const all = data?.countries ?? []
    const col = COLUMNS.find((c) => c.key === sort.key)
    const sorted = [...all].sort((a, b) => compareRows(a, b, sort.key, col.type, sort.dir))
    return sorted.map((row, index) => ({ ...row, seq: index + 1 }))
  }, [data, sort])

  const { rows, parseError, total } = useMemo(() => {
    const result = filterRows(sequenced, query)
    return { rows: result.rows, parseError: result.error, total: sequenced.length }
  }, [sequenced, query])

  const toggleSort = (column) => {
    setSort((prev) => {
      if (prev.key === column.key) return { ...prev, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
      // Text columns start A→Z, numeric ones start with the largest value.
      return { key: column.key, type: column.type, dir: column.type === 'number' ? 'desc' : 'asc' }
    })
  }

  if (status === 'loading') return <p className="status">Loading countries…</p>
  if (status === 'error') return <p className="status status-error">Could not load data: {error}</p>

  return (
    <section className="country-list">
      <h1>Country List</h1>
      <p className="subtitle">
        {total} countries. Click a column heading to sort it.
      </p>

      <div className="country-filter">
        <label htmlFor="country-filter-input" className="country-filter-label">
          Filter
        </label>
        <input
          id="country-filter-input"
          type="search"
          className="country-filter-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. population > 1M, currency = EUR, europe"
          autoComplete="off"
          spellCheck={false}
        />
        <p className="country-filter-help">
          Fields: {FILTER_FIELDS.join(', ')}. Operators: = != &gt; &gt;= &lt; &lt;= (text also accepts : for partial match).
          Numbers take k, m, bn, tn suffixes (e.g. 1M, 2.5bn). Join conditions with &amp;&amp;. A plain word matches country or continent names.
        </p>
        {parseError && <p className="country-filter-error">{parseError}</p>}
      </div>

      <p className="country-filter-count">
        Showing {rows.length} of {total}
      </p>

      <div className="country-table-wrap">
        <table className="country-table">
          <thead>
            <tr>
              <th scope="col" className="num">
                <span className="country-seq-heading">#</span>
              </th>
              {COLUMNS.map((column) => (
                <th key={column.key} scope="col" aria-sort={ariaSort(column, sort)}>
                  <button type="button" className="country-sort-button" onClick={() => toggleSort(column)}>
                    {column.label}
                    <span className="country-sort-icon" aria-hidden="true">
                      {sort.key === column.key ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.continentSlug}-${row.slug}`}>
                <td className="num country-seq">{row.seq}</td>
                <td>
                  {row.continentSlug && row.slug ? (
                    <Link to={`/continent/${row.continentSlug}/country/${row.slug}`}>{row.name}</Link>
                  ) : (
                    row.name
                  )}
                </td>
                <td>{row.continent}</td>
                <td className="num" title={row.population === null ? row.populationText || undefined : undefined}>
                  {formatCount(row.population, row.populationText)}
                </td>
                <td className="num">{formatCount(row.area)}</td>
                <td className="num">{formatDensity(row.populationDensity)}</td>
                <td className="num country-gdp" title={row.gdp === null ? undefined : `Latest GDP, year ${row.gdpYear}`}>
                  {formatGdp(row)}
                </td>
                <td className="num">
                  {row.gdpPerCapita === null ? '—' : `$${Math.round(row.gdpPerCapita).toLocaleString()}`}
                </td>
                <td className="num" title={row.rateDate ? `${row.rateUnit}, as of ${row.rateDate}` : undefined}>
                  {formatRate(row.rate)}
                  {row.rate !== null && row.rateUnit && (
                    <span className="country-table-muted"> {row.currency || row.currencyCode}</span>
                  )}
                </td>
                <td>{row.headOfState || '—'}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length + 1} className="country-table-empty">
                  No countries match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
