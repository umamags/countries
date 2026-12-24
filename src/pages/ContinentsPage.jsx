import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCountriesIndex } from '../data/IndexContext'
import { useFavorites } from '../data/FavoritesContext'
import WorldMap from '../components/WorldMap'
import Breadcrumb from '../components/Breadcrumb'

// Home page: map, continents and favorites. The Country List lives on its own page.
export default function ContinentsPage() {
  return (
    <div className="page">
      <Breadcrumb items={[{ label: 'Home' }]} />
      <ExploreView />
    </div>
  )
}

function ExploreView() {
  const { status, continents, error } = useCountriesIndex()
  const { favorites, toggleFavorite } = useFavorites()
  const navigate = useNavigate()

  const countryByName = useMemo(() => {
    const map = new Map()
    for (const continent of continents) {
      for (const country of continent.countries) {
        if (country.map_name) {
          map.set(country.map_name, { slug: country.slug, continentSlug: continent.slug, name: country.name })
        }
      }
    }
    return map
  }, [continents])

  if (status === 'loading') return <p className="status">Loading continents…</p>
  if (status === 'error') return <p className="status status-error">Could not load data: {error}</p>

  return (
    <>
      <h1>Explore the World</h1>
      <p className="subtitle">Choose a continent to see its countries.</p>
      <div className="map-container">
        <WorldMap
          mode="explore"
          countryByName={countryByName}
          onCountryClick={(country) => navigate(`/continent/${country.continentSlug}/country/${country.slug}`)}
        />
      </div>
      <div className="grid grid-continents">
        {continents.map((continent) => (
          <Link key={continent.slug} to={`/continent/${continent.slug}`} className="card continent-card">
            <h2>{continent.name}</h2>
            <span className="badge">
              {continent.countryCount} {continent.countryCount === 1 ? 'country' : 'countries'}
            </span>
          </Link>
        ))}
      </div>

      {favorites.length > 0 && (
        <section className="favorites-section">
          <h2>Favorites</h2>
          <div className="grid grid-countries">
            {favorites.map((country) => (
              <div key={`${country.continentSlug}-${country.slug}`} className="card country-card favorite-card">
                <Link to={`/continent/${country.continentSlug}/country/${country.slug}`}>{country.name}</Link>
                <button
                  type="button"
                  className="star-button"
                  aria-label={`Remove ${country.name} from favorites`}
                  onClick={() => toggleFavorite(country)}
                >
                  ★
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
