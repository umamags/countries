import { Link } from 'react-router-dom'

// Pulls the ISO code (e.g. "INR") from a currency name like "Indian Rupee (INR)".
function currencyCodeFrom(country) {
  const code = country.currency_history?.code
  if (code) return code
  const match = /\(([A-Z]{3})\)\s*$/.exec(country.currency || '')
  return match ? match[1] : ''
}

// Latest conversion rate (local currency units per 1 USD). Prefers the dated spot rate,
// then the latest annual rate from currency history, then the latest economics year.
function getConversionRate(country) {
  const rates = country.currency_history?.rates || []
  const latest = rates.length > 0 ? rates[rates.length - 1] : null
  const economics = country.economics || []
  const latestEconomics = [...economics].reverse().find((e) => e.exchange_rate_usd != null) || null

  if (latest?.latest_value != null) {
    return { value: latest.latest_value, basis: `Spot, ${latest.latest_date}` }
  }
  if (latest?.exchange_rate_usd != null) {
    return { value: latest.exchange_rate_usd, basis: `${latest.year}${latest.partial ? ' YTD avg' : ''}` }
  }
  if (latestEconomics) {
    return { value: latestEconomics.exchange_rate_usd, basis: `${latestEconomics.year}` }
  }
  return null
}

function formatConversionRate(country) {
  const rate = getConversionRate(country)
  if (!rate) return 'N/A'
  const digits = rate.value < 1 ? 4 : 2
  const code = currencyCodeFrom(country)
  return (
    <>
      {rate.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: digits })}
      {code && ` ${code}`}
      <span className="rate-basis">{rate.basis}</span>
    </>
  )
}

export default function CompareTable({ countries, attributes }) {
  const getAttributeValue = (country, attribute) => {
    if (attribute === 'historical_events' || attribute === 'sport' || attribute === 'national_anthem') {
      return '—'
    }

    if (attribute === 'currency_conversion_rate') {
      return formatConversionRate(country)
    }

    // Special handling for GDP - get from latest year in economics
    if (attribute === 'gdp_usd_billion') {
      const economics = country.economics || []
      const latest = economics.length > 0 ? economics[economics.length - 1] : null
      const value = latest ? latest[attribute] : null
      if (value === null || value === undefined) return 'N/A'
      return value.toFixed(2)
    }

    const value = country[attribute]

    if (value === null || value === undefined) return 'N/A'
    if (attribute === 'languages' && Array.isArray(value)) return value.join(', ')
    if (attribute === 'population' || attribute === 'area') {
      return value
    }
    if (typeof value === 'number') return value.toFixed(2)
    return value
  }

  const attributeLabels = {
    languages: 'Languages',
    population: 'Population (in millions)',
    currency: 'Currency',
    area: 'Area (km²)',
    head_of_state: 'Head of State',
    gdp_usd_billion: 'GDP (USD Billion)',
    gross_debt_pct_gdp: 'Gross Debt (% of GDP)',
    currency_conversion_rate: 'Currency Conversion Rate (per USD)',
    inflation_cpi_pct: 'Inflation (CPI %)',
    gross_debt_usd_billion: 'Gross Debt (USD Billion)',
    national_anthem: 'National Anthem',
    national_animal: 'National Animal',
    national_bird: 'National Bird',
    historical_events: 'Historical Events',
    sport: 'Sports',
  }

  return (
    <div className="compare-section">
      <h2>Comparison Table</h2>
      <div className="compare-table-wrapper">
        <table className="compare-table">
          <thead>
            <tr>
              <th>Attribute</th>
              {countries.map((country) => (
                <th key={country.name}>
                  <Link to={`/continent/${country.continent.toLowerCase().replace(/\s+/g, '-')}/country/${country.slug}`}>
                    {country.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {attributes.map((attribute) => (
              <tr key={attribute}>
                <td className="attribute-name">{attributeLabels[attribute] || attribute}</td>
                {countries.map((country) => (
                  <td key={country.name} className="attribute-value">
                    {getAttributeValue(country, attribute)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
