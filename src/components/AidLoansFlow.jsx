import '../styles/AidLoansFlow.css'

const STEPS = [
  {
    phase: 'Seek',
    tone: 'seek',
    title: 'Priorities set',
    body: 'Government identifies development needs and the funding gap in its national plan & budget.',
  },
  {
    phase: 'Seek',
    tone: 'seek',
    title: 'Financing requested',
    body: 'Requests go to bilateral donors, the World Bank & regional banks, the IMF and UN agencies.',
  },
  {
    phase: 'Agree',
    tone: 'agree',
    title: 'Appraisal',
    body: 'Donor checks feasibility, safeguards, and whether the country can carry more debt sustainably.',
  },
  {
    phase: 'Agree',
    tone: 'agree',
    title: 'Agreement signed',
    body: 'Grant or concessional-loan terms fixed: amount, interest, grace period, maturity. Cabinet or parliament often approves.',
  },
  {
    phase: 'Spend',
    tone: 'spend',
    title: 'Funds disbursed',
    body: 'Money released in tranches as conditions and milestones are met — the inflow counted in ODA received.',
  },
  {
    phase: 'Spend',
    tone: 'spend',
    title: 'Implementation',
    body: 'Ministries spend on roads, schools, health and more, under donor procurement and audit rules.',
  },
  {
    phase: 'Account',
    tone: 'account',
    title: 'Monitored & recorded',
    body: 'Joint progress reviews; the debt office records every loan and its repayment schedule.',
  },
  {
    phase: 'Repay',
    tone: 'repay',
    title: 'Repayment',
    body: 'After the grace period, principal + interest repaid over years. Grants are never repaid.',
  },
]

export default function AidLoansFlow() {
  return (
    <div className="aid-flow">
      <h4 className="aid-flow-title">How aid &amp; loans flow into a developing country</h4>
      <p className="aid-flow-subtitle">
        From a funding gap in the national plan to the final repayment — the life cycle of
        Official Development Assistance (ODA)
      </p>

      <ol className="aid-flow-steps">
        {STEPS.map((step, i) => (
          <li key={step.title} className={`aid-flow-step aid-flow-step--${step.tone}`}>
            <span className="aid-flow-phase">{step.phase}</span>
            <div className="aid-flow-step-head">
              <span className="aid-flow-num">{i + 1}</span>
              <span className="aid-flow-step-title">{step.title}</span>
            </div>
            <p className="aid-flow-step-body">{step.body}</p>
          </li>
        ))}
      </ol>

      <div className="aid-flow-formula">
        <p className="aid-flow-formula-main">
          Net ODA = new disbursements - principal repayments
        </p>
        <p className="aid-flow-formula-note">
          When repayments exceed new aid — typical of graduated economies like China and
          Thailand — net ODA turns negative.
        </p>
        <p className="aid-flow-formula-note">
          <code>oda_loans_net_usd_million</code> is the same calculation for the loan slice only.
        </p>
      </div>

      <div className="aid-flow-legend">
        <span className="aid-flow-legend-item">
          <span className="aid-flow-dot aid-flow-dot--grant"></span>
          <span>
            <strong>Grant</strong> — never repaid
          </span>
        </span>
        <span className="aid-flow-legend-item">
          <span className="aid-flow-dot aid-flow-dot--loan"></span>
          <span>
            <strong>Concessional loan</strong> — below-market interest, long maturity, repaid
            after a grace period
          </span>
        </span>
      </div>

      <p className="aid-flow-donors">
        Donors: bilateral governments · World Bank &amp; regional development banks · IMF · UN
        agencies · global funds (e.g. Gavi, Global Fund)
      </p>
    </div>
  )
}
