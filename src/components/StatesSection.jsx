import { Link, useNavigate } from 'react-router-dom'
import StateMap from './StateMap'
import { useStatesAtlas } from '../data/useStatesAtlas'
import { useJson } from '../data/useJson'

// "States & Provinces" on a country page: the regional map plus a link to each
// state's own page. Hidden when the country has neither a map nor state data.
export default function StatesSection({ countryName, continentSlug, countrySlug }) {
  const navigate = useNavigate()
  const index = useJson(`json/states/${countrySlug}/index.json`)
  const { featureCollection, status: atlasStatus } = useStatesAtlas()

  const states = index.status === 'ready' ? index.data.states || [] : []
  const linkableIsos = new Set(states.map((s) => s.iso_3166_2).filter(Boolean))
  const hasMap =
    atlasStatus === 'ready' &&
    featureCollection?.features.some((f) => f.properties && f.properties.admin === countryName)

  if (index.status === 'loading' || atlasStatus === 'loading') return null
  if (states.length === 0 && !hasMap) return null

  const stateHref = (slug) => `/continent/${continentSlug}/country/${countrySlug}/state/${slug}`
  const stateByIso = new Map(states.filter((s) => s.iso_3166_2).map((s) => [s.iso_3166_2, s]))

  return (
    <section className="detail-section">
      <h3>States &amp; Provinces</h3>
      <StateMap
        countryName={countryName}
        height={340}
        linkableIsos={linkableIsos}
        onRegionClick={(iso) => {
          const state = stateByIso.get(iso)
          if (state) navigate(stateHref(state.slug))
        }}
      />
      {states.length > 0 && (
        <ul className="state-link-grid">
          {states.map((state) => (
            <li key={state.slug}>
              <Link to={stateHref(state.slug)}>{state.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
