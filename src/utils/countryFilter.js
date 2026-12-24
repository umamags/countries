// Search-filter language for the Country List tab.
//
// A query is one or more clauses joined with "&&" (or ";"). Each clause is either
//   - a bare phrase: partial match on country name or continent name, e.g. "fri" or "europe"
//   - field OP value: e.g. "population > 1M", "currency = EUR", "continent : asia"
//
// Fields and operators:
//   population, area, gdp, rate, gdppc (GDP per capita), density (people per km²)
//                                numbers   =  !=  >  >=  <  <=   (value: 1M, 2.5bn, 1,000,000 ...)
//   country, continent, head     text      =  != (exact, case-insensitive)   :  ~ (partial)
//                                head = head of state
//   currency                     text      matches the ISO code or the currency name
//                                          = (exact code or name), != , : ~ (partial)
// Numbers accept k / m / bn / tn suffixes or the words thousand, million, billion, trillion.
// gdp is in USD and rate is local currency per USD, as shown in the table.

const FIELDS = {
  country: { kind: 'text', label: 'country' },
  continent: { kind: 'text', label: 'continent' },
  currency: { kind: 'currency', label: 'currency' },
  population: { kind: 'number', label: 'population' },
  area: { kind: 'number', label: 'area' },
  gdp: { kind: 'number', label: 'gdp' },
  rate: { kind: 'number', label: 'rate' },
  gdppc: { kind: 'number', label: 'gdppc' },
  density: { kind: 'number', label: 'density' },
  head: { kind: 'text', label: 'head' },
}

const ALIASES = {
  pop: 'population',
  fx: 'rate',
  exchange: 'rate',
  name: 'country',
  pcgdp: 'gdppc',
  pd: 'density',
  hos: 'head',
  leader: 'head',
}

const CLAUSE_RE = /^([a-z]+)\s*(>=|<=|!=|==|=|>|<|:|~)\s*(.+)$/i
const AMOUNT_RE = /^(-?\d[\d,]*(?:\.\d+)?)\s*([a-z]*)$/i
const MULTIPLIERS = {
  '': 1,
  k: 1e3,
  thousand: 1e3,
  m: 1e6,
  mn: 1e6,
  million: 1e6,
  b: 1e9,
  bn: 1e9,
  billion: 1e9,
  t: 1e12,
  tn: 1e12,
  trillion: 1e12,
}

// Lower-case and strip accents so "cote" matches "Côte d'Ivoire".
export function normalizeText(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function parseAmount(text) {
  const m = AMOUNT_RE.exec(text.trim())
  if (!m) return null
  const mult = MULTIPLIERS[m[2].toLowerCase()]
  if (mult === undefined) return null
  const n = Number(m[1].replace(/,/g, ''))
  return Number.isFinite(n) ? n * mult : null
}

// Turns a query into { clauses, error }. clauses are evaluated with matchesClause.
export function parseQuery(query) {
  const clauses = []
  const errors = []
  const parts = String(query ?? '')
    .split(/&&|;/)
    .map((p) => p.trim())
    .filter(Boolean)

  for (const part of parts) {
    const m = CLAUSE_RE.exec(part)
    if (!m) {
      clauses.push({ field: 'bare', op: '~', value: normalizeText(part) })
      continue
    }
    const rawField = m[1].toLowerCase()
    const field = FIELDS[rawField] ? rawField : ALIASES[rawField]
    if (!field) {
      errors.push(`Unknown field "${m[1]}"`)
      continue
    }
    const op = m[2] === '==' ? '=' : m[2]
    const rawValue = m[3].trim()
    const { kind } = FIELDS[field]

    if (kind === 'number') {
      const value = parseAmount(rawValue)
      if (value === null) {
        errors.push(`"${rawValue}" is not a number for ${field} (try 1M, 2.5bn or 1,000,000)`)
        continue
      }
      if (op === '~') {
        errors.push(`Use = or a comparison for ${field}`)
        continue
      }
      clauses.push({ field, op: op === ':' ? '=' : op, value })
    } else {
      if (!['=', '!=', ':', '~'].includes(op)) {
        errors.push(`Operator ${op} does not apply to ${field}`)
        continue
      }
      clauses.push({ field, op, value: normalizeText(rawValue) })
    }
  }

  return { clauses, error: errors.length ? errors.join('; ') : null }
}

const NUMBER_FIELDS = {
  population: 'population',
  area: 'area',
  gdp: 'gdp',
  rate: 'rate',
  gdppc: 'gdpPerCapita',
  density: 'populationDensity',
}

function compareNumber(actual, op, expected) {
  if (actual === null || actual === undefined) return false
  switch (op) {
    case '=':
      return actual === expected
    case '!=':
      return actual !== expected
    case '>':
      return actual > expected
    case '>=':
      return actual >= expected
    case '<':
      return actual < expected
    case '<=':
      return actual <= expected
    default:
      return false
  }
}

function matchesText(haystacks, op, value) {
  const hits = (fn) => haystacks.some((h) => fn(normalizeText(h)))
  switch (op) {
    case '=':
      return hits((h) => h === value)
    case '!=':
      return !hits((h) => h === value)
    default: // ':' and '~' are partial
      return hits((h) => h.includes(value))
  }
}

export function matchesClause(row, clause) {
  if (clause.field === 'bare') {
    return matchesText([row.name, row.continent], '~', clause.value)
  }
  if (clause.field in NUMBER_FIELDS) {
    return compareNumber(row[NUMBER_FIELDS[clause.field]], clause.op, clause.value)
  }
  if (clause.field === 'head') return matchesText([row.headOfState ?? ''], clause.op, clause.value)
  if (clause.field === 'country') return matchesText([row.name], clause.op, clause.value)
  if (clause.field === 'continent') return matchesText([row.continent], clause.op, clause.value)
  if (clause.field === 'currency') {
    // "Euro (EUR)" -> also searchable as "euro"; the code is matched on its own.
    const name = String(row.currency ?? '').replace(/\s*\([^)]*\)\s*$/, '')
    return matchesText([row.currencyCode ?? '', name], clause.op, clause.value)
  }
  return false
}

// Returns the rows that satisfy every clause, plus any parse error.
// On a parse error the clauses that did parse are still applied.
export function filterRows(rows, query) {
  const { clauses, error } = parseQuery(query)
  if (clauses.length === 0) return { rows, error }
  const matched = rows.filter((row) => clauses.every((c) => matchesClause(row, c)))
  return { rows: matched, error }
}

export const FILTER_FIELDS = Object.keys(FIELDS)
