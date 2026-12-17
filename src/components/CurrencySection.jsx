import { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import '../styles/CurrencySection.css'

function formatRate(value) {
  if (value === null || value === undefined) return '—'
  if (value >= 1000) return value.toLocaleString(undefined, { maximumFractionDigits: 0 })
  if (value >= 100) return value.toLocaleString(undefined, { maximumFractionDigits: 1 })
  if (value >= 1) return value.toLocaleString(undefined, { maximumFractionDigits: 3 })
  return value.toLocaleString(undefined, { maximumFractionDigits: 4 })
}

export default function CurrencySection({ currencyHistory, countryName }) {
  const chartRef = useRef(null)
  const [scale, setScale] = useState('linear')

  const rates = currencyHistory?.rates || []
  const points = rates.filter((r) => r.exchange_rate_usd !== null && r.exchange_rate_usd !== undefined)
  const code = currencyHistory?.code || ''
  const latest = rates.length > 0 ? rates[rates.length - 1] : null
  const firstPoint = points.length > 0 ? points[0] : null
  const lastPoint = points.length > 0 ? points[points.length - 1] : null

  useEffect(() => {
    if (!chartRef.current || points.length === 0) return

    const draw = () => {
      if (!chartRef.current) return
      const margin = { top: 20, right: 20, bottom: 30, left: 56 }
      const width = chartRef.current.clientWidth - margin.left - margin.right
      const height = 280 - margin.top - margin.bottom
      if (width <= 0) return

      const svg = d3
        .select(chartRef.current)
        .html('')
        .append('svg')
        .attr('width', width + margin.left + margin.right)
        .attr('height', height + margin.top + margin.bottom)
        .append('g')
        .attr('transform', `translate(${margin.left},${margin.top})`)

      const xScale = d3
        .scaleLinear()
        .domain(d3.extent(points, (d) => d.year))
        .range([0, width])

      const yMax = d3.max(points, (d) => d.exchange_rate_usd)
      const yMin = d3.min(points, (d) => d.exchange_rate_usd)
      const yScale =
        scale === 'log'
          ? d3.scaleLog().domain([yMin * 0.85, yMax * 1.18]).range([height, 0])
          : d3.scaleLinear().domain([0, yMax * 1.05]).range([height, 0])

      const line = d3
        .line()
        .defined((d) => d.exchange_rate_usd !== null && d.exchange_rate_usd !== undefined)
        .x((d) => xScale(d.year))
        .y((d) => yScale(d.exchange_rate_usd))

      svg
        .append('path')
        .datum(rates)
        .attr('fill', 'none')
        .attr('stroke', 'var(--accent)')
        .attr('stroke-width', 2)
        .attr('d', line)

      const xAxis = d3.axisBottom(xScale).tickFormat(d3.format('d')).ticks(8)
      const yAxis = d3.axisLeft(yScale).ticks(6).tickFormat((d) => formatRate(d))

      svg
        .append('g')
        .attr('transform', `translate(0,${height})`)
        .style('color', 'var(--text)')
        .call(xAxis)

      svg.append('g').style('color', 'var(--text)').call(yAxis)

      const tooltip = d3
        .select('body')
        .append('div')
        .attr('class', 'currency-tooltip')
        .style('position', 'absolute')
        .style('background', 'var(--bg-raised)')
        .style('color', 'var(--text-h)')
        .style('border', '1px solid var(--border)')
        .style('border-radius', '6px')
        .style('padding', '8px 12px')
        .style('font-size', '14px')
        .style('pointer-events', 'none')
        .style('opacity', 0)

      svg
        .selectAll('.currency-dot')
        .data(points)
        .enter()
        .append('circle')
        .attr('cx', (d) => xScale(d.year))
        .attr('cy', (d) => yScale(d.exchange_rate_usd))
        .attr('r', 3.5)
        .attr('fill', 'var(--accent)')
        .attr('class', 'currency-dot')
        .on('mouseover', (event, d) => {
          tooltip
            .style('opacity', 1)
            .html(
              `<strong>${d.year}${d.partial ? ' (year to date)' : ''}</strong><br/>1 USD = ${formatRate(d.exchange_rate_usd)} ${code}` +
                (d.latest_value
                  ? `<br/>Latest: ${formatRate(d.latest_value)} ${code} (${d.latest_date})`
                  : '')
            )
            .style('left', event.pageX + 10 + 'px')
            .style('top', event.pageY - 28 + 'px')
        })
        .on('mouseout', () => {
          tooltip.style('opacity', 0)
        })

      return tooltip
    }

    let tooltip = draw()
    const onResize = () => {
      if (tooltip) tooltip.remove()
      tooltip = draw()
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      if (tooltip) tooltip.remove()
      d3.selectAll('.currency-tooltip').remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currencyHistory, scale])

  if (!currencyHistory) {
    return null
  }

  const downloadCsv = () => {
    const header = ['year', `${code}_per_USD`, 'latest_value', 'latest_date']
    const rows = rates.map((r) =>
      [
        r.year,
        r.exchange_rate_usd ?? '',
        r.latest_value ?? '',
        r.latest_date ?? '',
      ].join(',')
    )
    const csv = [header.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const slug = (countryName || 'country').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const link = document.createElement('a')
    link.href = url
    link.download = `${slug}-currency-usd-${rates[0]?.year}-${rates[rates.length - 1]?.year}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <section className="detail-section currency-section">
      <div className="currency-header">
        <h3>Conversion rate of US$</h3>
        {points.length > 0 && (
          <button type="button" className="currency-download" onClick={downloadCsv}>
            Download CSV
          </button>
        )}
      </div>

      {points.length === 0 ? (
        <p className="currency-note">{currencyHistory.note || 'No exchange-rate series available.'}</p>
      ) : (
        <>
          <p className="currency-summary">
            {latest?.latest_value ? (
              <>
                Latest: <strong>1 USD = {formatRate(latest.latest_value)} {code}</strong> ({latest.latest_date})
                {' · '}
              </>
            ) : null}
            {currencyHistory.currency} ({code}) per US dollar, annual average, {firstPoint.year}–{lastPoint.year}:{' '}
            {formatRate(firstPoint.exchange_rate_usd)} → {formatRate(lastPoint.exchange_rate_usd)}
            {lastPoint.partial ? ' (2026 year to date)' : ''}
          </p>

          <div className="currency-controls">
            <button
              type="button"
              className={scale === 'linear' ? 'currency-scale-btn active' : 'currency-scale-btn'}
              onClick={() => setScale('linear')}
            >
              Linear
            </button>
            <button
              type="button"
              className={scale === 'log' ? 'currency-scale-btn active' : 'currency-scale-btn'}
              onClick={() => setScale('log')}
            >
              Log
            </button>
          </div>

          <div className="currency-chart" ref={chartRef} />

          {currencyHistory.note && <p className="currency-note">{currencyHistory.note}</p>}
          {currencyHistory.source && (
            <p className="currency-source">
              <em>Source: {currencyHistory.source}</em>
            </p>
          )}
        </>
      )}
    </section>
  )
}
