import { useNavigate, useParams, Link } from 'react-router-dom'
import { useContinent } from '../data/IndexContext'
import { useJson } from '../data/useJson'
import StateMap from '../components/StateMap'
import LivingInCinema from '../components/LivingInCinema'
import Breadcrumb from '../components/Breadcrumb'

export default function StateDetailPage() {
  const { continentSlug, countrySlug, stateSlug } = useParams()
  const { continent, status: indexStatus } = useContinent(continentSlug)
  const index = useJson(`json/states/${countrySlug}/index.json`)
  const state = useJson(`json/states/${countrySlug}/${stateSlug}.json`)
  const navigate = useNavigate()

  const stateList = index.status === 'ready' ? index.data.states || [] : []
  const linkableIsos = new Set(stateList.map((s) => s.iso_3166_2).filter(Boolean))

  if (indexStatus === 'loading') return <p className="status">Loading…</p>
  if (!continent) return <p className="status status-error">Continent not found.</p>
  if (index.status === 'loading' || state.status === 'loading') return <p className="status">Loading state…</p>
  if (state.status === 'error') return <p className="status status-error">State not found.</p>

  const countryName = index.data.country
  const countryPath = `/continent/${continent.slug}/country/${countrySlug}`
  const current = state.data
  const stateByIso = new Map(stateList.filter((s) => s.iso_3166_2).map((s) => [s.iso_3166_2, s]))

  return (
    <div className="page">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: continent.name, to: `/continent/${continent.slug}` },
          { label: countryName, to: countryPath },
          { label: current.state },
        ]}
      />
      <h1>{current.state}</h1>
      <p>
        <Link to={countryPath}>← Back to {countryName}</Link>
      </p>

      <section className="detail-section">
        <h3>Location</h3>
        <StateMap
          countryName={countryName}
          height={340}
          highlightIso={current.iso_3166_2}
          linkableIsos={linkableIsos}
          onRegionClick={(iso) => {
            const other = stateByIso.get(iso)
            if (other && other.slug !== stateSlug) navigate(`${countryPath}/state/${other.slug}`)
          }}
        />
      </section>

      <LivingInCinema blogs={current.blogs} videos={current.youtube_videos} />
    </div>
  )
}
