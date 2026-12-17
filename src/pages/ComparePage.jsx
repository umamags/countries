import { useState, useMemo, useEffect } from 'react'
import { useCountriesIndex } from '../data/IndexContext'
import Breadcrumb from '../components/Breadcrumb'
import CompareCountrySelector from '../components/CompareCountrySelector'
import CompareTable from '../components/CompareTable'
import CompareCharts from '../components/CompareCharts'
import CompareEvents from '../components/CompareEvents'
import '../styles/ComparePage.css'

const MAX_COUNTRIES = 5

const DEFAULT_COUNTRIES = ['United States of America', 'India', 'China', 'Germany', 'Australia']
const DEFAULT_ATTRIBUTES = ['languages', 'population', 'currency', 'area', 'gdp_usd_billion', 'currency_conversion_rate']

// Quick comparisons: a country plus four neighbours (five slots in total).
// Neighbours are the land neighbours from the world map. Where a country has
// more than four, the four most populous are used. The exceptions are noted:
// - USA has only two land neighbours, so Cuba and Russia (nearest by sea) fill the gap.
// - Botswana's border with Zambia (Kazungula tripoint) is missing from the map data, so it is added by hand.
// - Brazil's list leaves out France, which shares a border only through French Guiana (an overseas territory).
// The rankings are based on the country data files: population and GDP use the latest economics year,
// and area excludes Antarctica, which is not a country in the usual sense.
const COMPARISON_PRESETS = [
  { label: 'India & neighbours', countries: ['India', 'China', 'Pakistan', 'Bangladesh', 'Myanmar'] },
  { label: 'USA & neighbours', countries: ['United States of America', 'Canada', 'Mexico', 'Cuba', 'Russia'] },
  { label: 'Germany & neighbours', countries: ['Germany', 'France', 'Poland', 'Netherlands', 'Belgium'] },
  { label: 'Botswana & neighbours', countries: ['Botswana', 'South Africa', 'Zimbabwe', 'Namibia', 'Zambia'] },
  { label: 'Brazil & neighbours', countries: ['Brazil', 'Argentina', 'Colombia', 'Peru', 'Venezuela'] },
  {
    label: '5 most populated',
    countries: ['India', 'China', 'United States of America', 'Indonesia', 'Pakistan'],
  },
  { label: 'Top 5 in GDP', countries: ['United States of America', 'China', 'Germany', 'Japan', 'India'] },
  { label: 'Top 5 largest', countries: ['Russia', 'Canada', 'United States of America', 'China', 'Brazil'] },
]

const ALL_ATTRIBUTES = [
  'languages',
  'population',
  'currency',
  'area',
  'head_of_state',
  'gdp_usd_billion',
  'gross_debt_pct_gdp',
  'currency_conversion_rate',
  'inflation_cpi_pct',
  'gross_debt_usd_billion',
  'national_anthem',
  'national_animal',
  'national_bird',
  'historical_events',
  'sport',
]

const toSlots = (names) =>
  Array.from({ length: MAX_COUNTRIES }, (_, i) => ({
    country: names[i] ?? null,
    included: Boolean(names[i]),
  }))

export default function ComparePage() {
  const { continents } = useCountriesIndex()
  // Each slot is one country picker row: the chosen country (or null) and whether it is ticked for comparison.
  const [slots, setSlots] = useState(() => toSlots(DEFAULT_COUNTRIES))
  const [selectedAttributes, setSelectedAttributes] = useState(DEFAULT_ATTRIBUTES)
  const [includeCharts, setIncludeCharts] = useState(false)
  const [loadedCountries, setLoadedCountries] = useState([])

  const countryIndexData = useMemo(() => {
    const map = new Map()
    for (const continent of continents) {
      for (const country of continent.countries) {
        map.set(country.name, { ...country, continent: continent.name })
      }
    }
    return map
  }, [continents])

  const allCountries = useMemo(() => Array.from(countryIndexData.keys()).sort(), [countryIndexData])

  // Countries that are ticked for comparison, in slot order.
  const tickedNames = useMemo(
    () => slots.filter((s) => s.included && s.country).map((s) => s.country),
    [slots]
  )
  const tickedKey = tickedNames.join('|')

  // Fetch full country data for each ticked country
  useEffect(() => {
    let cancelled = false
    const loadCountriesData = async () => {
      const data = []
      for (const countryName of tickedKey ? tickedKey.split('|') : []) {
        if (countryIndexData.has(countryName)) {
          const indexData = countryIndexData.get(countryName)
          try {
            const response = await fetch(
              `${import.meta.env.BASE_URL}json/${indexData.continent}/${indexData.slug}.json`
            )
            const countryData = await response.json()
            data.push({
              name: countryName,
              ...indexData,
              ...countryData,
            })
          } catch (error) {
            console.error(`Failed to load data for ${countryName}:`, error)
            data.push({
              name: countryName,
              ...indexData,
            })
          }
        }
      }
      if (!cancelled) setLoadedCountries(data)
    }

    loadCountriesData()
    return () => {
      cancelled = true
    }
  }, [tickedKey, countryIndexData])

  const handleCountryChange = (index, countryName) => {
    setSlots((prev) =>
      prev.map((slot, i) =>
        i === index
          ? { country: countryName === 'None' ? null : countryName, included: countryName !== 'None' }
          : slot
      )
    )
  }

  const handleIncludeChange = (index, included) => {
    setSlots((prev) => prev.map((slot, i) => (i === index ? { ...slot, included } : slot)))
  }

  const applyPreset = (preset) => {
    setSlots(toSlots(preset.countries))
  }

  const toggleAttribute = (attribute) => {
    setSelectedAttributes((prev) =>
      prev.includes(attribute) ? prev.filter((a) => a !== attribute) : [...prev, attribute]
    )
  }

  const selectAllAttributes = () => setSelectedAttributes(ALL_ATTRIBUTES)
  const clearAttributes = () => setSelectedAttributes([])

  const chosenNames = slots.map((s) => s.country).filter(Boolean)
  // Only ticked countries are compared. Unticking drops a country right away, without waiting for a refetch.
  const activeCountries = loadedCountries.filter((c) => tickedNames.includes(c.name))
  const canCompare = activeCountries.length >= 2

  return (
    <div className="page">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Compare Countries' }]} />
      <h1>Compare Countries</h1>

      <div className="compare-presets">
        <h3>Quick comparisons</h3>
        <p className="compare-presets-hint">Fills the five country slots with a preset group.</p>
        <div className="preset-buttons">
          {COMPARISON_PRESETS.map((preset) => (
            <button key={preset.label} type="button" className="preset-button" onClick={() => applyPreset(preset)}>
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="compare-controls">
        <div className="country-selectors">
          <h3>Select Countries (up to {MAX_COUNTRIES})</h3>
          <div className="selectors-grid">
            {slots.map((slot, index) => (
              <div key={index} className="selector-row">
                <input
                  type="checkbox"
                  className="selector-include"
                  checked={slot.included}
                  disabled={!slot.country}
                  onChange={(e) => handleIncludeChange(index, e.target.checked)}
                  aria-label={slot.country ? `Include ${slot.country} in comparison` : `Slot ${index + 1} is empty`}
                  title={slot.country ? 'Include in comparison' : 'Choose a country first'}
                />
                <CompareCountrySelector
                  value={slot.country}
                  onChange={(name) => handleCountryChange(index, name)}
                  allCountries={allCountries}
                  selectedCountries={chosenNames}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="attribute-selectors">
          <div className="attribute-header">
            <h3>Attributes to Compare</h3>
            <div className="attribute-actions">
              <button type="button" className="link-button" onClick={selectAllAttributes}>
                Select All
              </button>
              <span aria-hidden="true">|</span>
              <button type="button" className="link-button" onClick={clearAttributes}>
                None
              </button>
            </div>
          </div>
          <div className="attributes-list">
            {ALL_ATTRIBUTES.map((attr) => (
              <label key={attr} className="attribute-checkbox">
                <input
                  type="checkbox"
                  checked={selectedAttributes.includes(attr)}
                  onChange={() => toggleAttribute(attr)}
                />
                <span>{attr.replace(/_/g, ' ').toUpperCase()}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="charts-toggle">
          <label className="chart-checkbox">
            <input type="checkbox" checked={includeCharts} onChange={(e) => setIncludeCharts(e.target.checked)} />
            <span>Include Economics Charts</span>
          </label>
        </div>
      </div>

      {!canCompare && (
        <div className="compare-error">
          <p>Please tick at least 2 countries to compare.</p>
        </div>
      )}

      {canCompare && (
        <>
          {selectedAttributes.length === 0 && (
            <div className="compare-error">
              <p>Select at least one attribute to compare.</p>
            </div>
          )}

          <CompareTable countries={activeCountries} attributes={selectedAttributes} />

          {includeCharts && <CompareCharts countries={activeCountries} />}

          {(selectedAttributes.includes('historical_events') || selectedAttributes.includes('sport')) && (
            <CompareEvents countries={activeCountries} />
          )}
        </>
      )}
    </div>
  )
}
