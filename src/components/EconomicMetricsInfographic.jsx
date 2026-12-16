import '../styles/EconomicMetricsInfographic.css'

const METRICS = [
  {
    symbol: 'GDP',
    tone: 'gdp',
    title: 'Gross Domestic Product',
    body: 'Total value of all goods and services produced in a country in a year. The main gauge of economic size & health.',
    foot: 'GDP = C + I + G + (X - M)',
  },
  {
    symbol: '$',
    tone: 'debt',
    title: 'Gross Debt',
    body: 'Everything the government owes from borrowing — bonds and loans, including money it owes itself (intragovernmental debt). The accumulated result of past deficits.',
    foot: 'Built up deficit by deficit',
  },
  {
    symbol: '%',
    tone: 'ratio',
    title: 'Debt-to-GDP Ratio',
    body: "Government debt as a percentage of one year's GDP. At 100%, debt equals a full year of economic output. The key gauge of debt sustainability.",
    foot: 'Debt / GDP x 100',
  },
  {
    symbol: 'CPI',
    tone: 'inflation',
    title: 'Inflation',
    body: 'The rate at which prices rise over time, shrinking what money can buy. Tracked with the Consumer Price Index (CPI).',
    foot: 'Prices up, money weaker',
  },
]

const CHAIN = [
  { label: 'Inflation rises', tone: 'inflation' },
  { label: 'Central bank raises interest rates', tone: 'debt' },
  { label: 'New borrowing & refinancing cost more', tone: 'cost' },
  { label: 'Debt servicing eats more of the budget', tone: 'danger' },
]

const TRENDS = [
  {
    title: 'Ratio rising during growth',
    body: 'The most worrying signal: debt-to-GDP climbs even while the economy grows. Spending is outpacing revenue — a structural problem, not a bad year.',
  },
  {
    title: 'Debt + inflation + rising rates',
    body: 'A vicious cycle: rates rise faster than inflation erodes the debt, servicing costs explode, forcing still more borrowing — and crowding out productive investment.',
  },
  {
    title: 'The debt trap (90%+)',
    body: 'Beyond roughly 90% of GDP, debt turns self-reinforcing:',
    loop: 'High debt, higher borrowing costs, more debt, slower growth, repeat...',
  },
  {
    title: 'Structural deficits',
    body: 'Deficits that persist even in good times — spending above revenue year after year, whatever the economy is doing — push the debt-to-GDP ratio up inevitably. Unsustainable in the long run.',
  },
  {
    title: 'Debt without productive assets',
    body: 'Borrowing that funds consumption or transfer payments, rather than infrastructure and productive capital, creates no future growth to service itself. The debt remains; the benefit is spent.',
  },
]

export default function EconomicMetricsInfographic() {
  return (
    <div className="econ-info">
      <h4 className="econ-info-title">Economic metrics &amp; how they interact</h4>
      <p className="econ-info-subtitle">
        GDP, government debt, the debt-to-GDP ratio and inflation — and the forces that make
        debt sustainable or dangerous
      </p>

      <h5 className="econ-info-section-label">The four metrics</h5>
      <div className="econ-info-metrics">
        {METRICS.map((m) => (
          <article key={m.title} className={`econ-info-card econ-info-card--${m.tone}`}>
            <div className="econ-info-card-head">
              <span className="econ-info-badge">{m.symbol}</span>
              <span className="econ-info-card-title">{m.title}</span>
            </div>
            <p className="econ-info-card-body">{m.body}</p>
            <p className="econ-info-card-foot">{m.foot}</p>
          </article>
        ))}
      </div>

      <h5 className="econ-info-section-label">How they interact</h5>
      <div className="econ-info-pair">
        <article className="econ-info-card econ-info-card--gdp">
          <p className="econ-info-card-title econ-info-card-title--lg">
            GDP growth vs debt growth
          </p>
          <p className="econ-info-card-body">
            What matters is the race between the two. The ratio is a fraction — grow the
            denominator (GDP) faster than the numerator (debt) and it falls on its own.
          </p>
          <p className="econ-info-outcome econ-info-outcome--good">
            GDP grows faster than debt: ratio falls, fiscal health improves
          </p>
          <p className="econ-info-outcome econ-info-outcome--bad">
            Debt grows faster than GDP: ratio rises, fiscal stress builds
          </p>
        </article>
        <article className="econ-info-card econ-info-card--ratio">
          <p className="econ-info-card-title econ-info-card-title--lg">
            Real growth is what counts
          </p>
          <p className="econ-info-formula">Real growth = nominal GDP growth - inflation</p>
          <p className="econ-info-card-body">
            Nominal growth can flatter. If GDP grows 7% while prices rise 6%, the economy
            really grew only about 1%. True fiscal sustainability comes from real,
            productivity-led growth — not from inflation inflating the numbers.
          </p>
        </article>
      </div>

      <article className="econ-info-card econ-info-card--inflation econ-info-sword">
        <p className="econ-info-card-title econ-info-card-title--lg econ-info-sword-title">
          Inflation: a double-edged sword
        </p>
        <div className="econ-info-sword-halves">
          <div className="econ-info-sword-half">
            <p className="econ-info-sword-head econ-info-sword-head--good">
              <span className="econ-info-badge econ-info-badge--good">+</span> Helps the
              borrower
            </p>
            <p className="econ-info-card-body">
              Moderate inflation erodes the real value of existing debt — the government
              repays in money worth less than what it originally borrowed.
            </p>
          </div>
          <div className="econ-info-sword-half">
            <p className="econ-info-sword-head econ-info-sword-head--bad">
              <span className="econ-info-badge econ-info-badge--bad">!</span> Hurts the
              economy
            </p>
            <p className="econ-info-card-body">
              High inflation cuts purchasing power and real wages, and pushes interest rates
              up — making every new loan the government takes more expensive.
            </p>
          </div>
        </div>
      </article>

      <p className="econ-info-chain-title">Interest rates &amp; the cost of debt</p>
      <ol className="econ-info-chain">
        {CHAIN.map((step) => (
          <li key={step.label} className={`econ-info-chain-step econ-info-card--${step.tone}`}>
            {step.label}
          </li>
        ))}
      </ol>

      <h5 className="econ-info-section-label">Concerning trends — five warning signs</h5>
      <div className="econ-info-trends">
        {TRENDS.map((t, i) => (
          <article key={t.title} className="econ-info-card econ-info-card--danger">
            <div className="econ-info-card-head">
              <span className="econ-info-badge">{i + 1}</span>
              <span className="econ-info-card-title">{t.title}</span>
            </div>
            <p className="econ-info-card-body">{t.body}</p>
            {t.loop && <p className="econ-info-loop">{t.loop}</p>}
          </article>
        ))}
      </div>

      <div className="econ-info-bottomline">
        <p className="econ-info-bottomline-label">The bottom line</p>
        <p className="econ-info-bottomline-text">
          Debt stays manageable when real growth outpaces debt growth — and turns dangerous
          when borrowing funds consumption instead of growth.
        </p>
      </div>
    </div>
  )
}
