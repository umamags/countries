import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { geoArea, geoBounds, geoCentroid, geoContains, geoDistance, geoMercator, geoPath } from 'd3-geo'
import { useWorldAtlas } from '../data/useWorldAtlas'
import { useCountriesIndex } from '../data/IndexContext'

const WIDTH = 600
const HEIGHT = 340
const PADDING = 16

// A point guaranteed to lie inside the feature, as close as possible to its
// centroid. The centroid itself can fall outside irregular countries, so if it
// is outside, search a grid over the bounds for the nearest point inside.
function interiorPoint(feature) {
  const centroid = geoCentroid(feature)
  if (geoContains(feature, centroid)) return centroid
  const [[west, south], [east, north]] = geoBounds(feature)
  const steps = 12
  let best = null
  let bestDistance = Infinity
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= steps; j++) {
      const point = [west + ((east - west) * i) / steps, south + ((north - south) * j) / steps]
      if (!geoContains(feature, point)) continue
      const distance = geoDistance(point, centroid)
      if (distance < bestDistance) {
        bestDistance = distance
        best = point
      }
    }
  }
  return best ?? centroid
}

// Only the largest polygon part of a country is used for the zoom, so far-flung
// parts (Alaska, French Guiana, ...) don't shrink the view. All parts are still drawn.
function mainlandFeature(feature) {
  const geometry = feature.geometry
  if (!geometry) return null
  if (geometry.type !== 'MultiPolygon') return feature
  let best = null
  let bestArea = -1
  for (const polygon of geometry.coordinates) {
    const area = geoArea({ type: 'Polygon', coordinates: polygon })
    if (area > bestArea) {
      bestArea = area
      best = polygon
    }
  }
  return { type: 'Feature', properties: feature.properties, geometry: { type: 'Polygon', coordinates: best } }
}

/**
 * Map of a country and its land neighbours, zoomed to fit them. The country is
 * highlighted; neighbours that have a page on this site are clickable and go to
 * that page. Hidden when the country has no shape in the world map.
 *
 * countryName: the country's name in the world map (its map_name).
 */
export default function NeighborMap({ countryName, height = HEIGHT }) {
  const navigate = useNavigate()
  const { status, featureCollection, colorByName, neighborsByName } = useWorldAtlas()
  const { continents } = useCountriesIndex()

  // Map name -> { slug, continentSlug } for every country that has a page here.
  const pageByMapName = useMemo(() => {
    const lookup = new Map()
    continents.forEach((continent) => {
      continent.countries.forEach((c) => {
        lookup.set(c.map_name ?? c.name, { slug: c.slug, continentSlug: continent.slug })
      })
    })
    return lookup
  }, [continents])

  const view = useMemo(() => {
    if (!featureCollection || !neighborsByName) return null
    const featureByName = new Map(featureCollection.features.map((f) => [f.properties?.name, f]))
    const focus = featureByName.get(countryName)
    if (!focus) return null

    const neighborNames = neighborsByName.get(countryName) ?? []
    const neighborFeatures = neighborNames.map((n) => featureByName.get(n)).filter(Boolean)

    const focusMainland = mainlandFeature(focus)
    const fitFeatures = [focusMainland, ...neighborFeatures.map(mainlandFeature)].filter(Boolean)
    const [centerLon] = geoCentroid(focusMainland)
    const targetPoint = interiorPoint(focusMainland)
    // Rotate to the country's centre first so countries crossing the antimeridian
    // (e.g. Russia, Fiji) fit correctly, as in StateMap.
    const projection = geoMercator()
      .rotate([-centerLon, 0])
      .fitExtent(
        [
          [PADDING, PADDING],
          [WIDTH - PADDING, height - PADDING],
        ],
        { type: 'FeatureCollection', features: fitFeatures }
      )

    const [targetX, targetY] = projection(targetPoint)
    return { focus, neighborFeatures, path: geoPath(projection), target: { x: targetX, y: targetY } }
  }, [featureCollection, neighborsByName, countryName, height])

  if (status !== 'ready' || !view) return null

  const { focus, neighborFeatures, path, target } = view
  const neighborCount = neighborFeatures.length

  return (
    <div className="country-map-column">
      <div className="map-frame">
      <svg
        className="world-map world-map-focus"
        viewBox={`0 0 ${WIDTH} ${height}`}
        role="img"
        aria-label={`${countryName} and its neighbouring countries`}
      >
        {neighborFeatures.map((f) => {
          const name = f.properties?.name
          const page = pageByMapName.get(name)
          const colorIndex = colorByName?.get(name)
          const classes = ['map-country']
          if (page && colorIndex != null && colorIndex >= 0) classes.push(`map-country-color-${colorIndex}`)
          if (page) classes.push('is-clickable')
          return (
            <path
              key={name}
              d={path(f)}
              className={classes.join(' ')}
              onClick={page ? () => navigate(`/continent/${page.continentSlug}/country/${page.slug}`) : undefined}
            >
              <title>{page ? name : `${name} (no page yet)`}</title>
            </path>
          )
        })}
        <path d={path(focus)} className="map-country is-highlighted">
          <title>{countryName}</title>
        </path>
        {Number.isFinite(target.x) && Number.isFinite(target.y) && (
          <g className="neighbor-target" aria-hidden="true">
            <circle cx={target.x} cy={target.y} r={13} />
            <circle cx={target.x} cy={target.y} r={7.5} />
            <circle cx={target.x} cy={target.y} r={2.6} className="neighbor-target-dot" />
          </g>
        )}
      </svg>
      </div>
      <p className="map-caption neighbor-map-note">
        {`◎ ${countryName}. `}
        {neighborCount === 0
          ? 'No land neighbours (island or overseas territory).'
          : `Neighbouring countries: ${neighborFeatures.map((f) => f.properties.name).join(', ')}.`}
      </p>
    </div>
  )
}
