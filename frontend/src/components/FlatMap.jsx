import { useEffect } from 'react'
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { MapAttribution, TranslatedZoomControl, OSM_ATTRIBUTION, OSM_TILE_URL } from './MapControls.jsx'
import { MAP_CENTRE, MAP_COLOURS, MAP_ZOOM } from '../utils/constants.js'

// The backup for CityMap, with the same sites and colours but no 3D. Used on
// devices without WebGL and when the 3D map service does not answer.

function FitToSites({ home, frame }) {
  const map = useMap()
  useEffect(() => {
    if (home.length > 0) map.fitBounds(home.map(([lng, lat]) => [lat, lng]), { padding: [48, 48], maxZoom: 14 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame])
  return null
}

export default function FlatMap({ sites, home, frame, selectedId, onSelect }) {
  return (
    <MapContainer center={MAP_CENTRE} zoom={MAP_ZOOM} zoomControl={false} attributionControl={false} className="h-full w-full">
      <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
      <TranslatedZoomControl position="bottomright" />
      <MapAttribution />
      <FitToSites home={home} frame={frame} />
      {/* className is a prop of its own: inside pathOptions it arrives too late in the published build. */}
      {sites
        .filter((site) => site.group !== 'clean')
        .map((site) => (
          <CircleMarker
            key={`ripple-${site.id}`}
            center={[site.lat, site.lng]}
            radius={9}
            interactive={false}
            className="map-ripple"
            pathOptions={{ color: MAP_COLOURS.light[site.group], weight: 2, fill: false }}
          />
        ))}
      {sites.map((site) => {
        const isSelected = site.id === selectedId
        return (
          <CircleMarker
            key={site.id}
            center={[site.lat, site.lng]}
            radius={isSelected ? 13 : 9}
            pathOptions={{ color: isSelected ? '#0b1220' : '#ffffff', weight: isSelected ? 4 : 2, fillColor: MAP_COLOURS.light[site.group], fillOpacity: 0.95 }}
            eventHandlers={{ click: () => onSelect(site.id) }}
          >
            <Tooltip direction="top" offset={[0, -8]}>{site.label}</Tooltip>
          </CircleMarker>
        )
      })}
    </MapContainer>
  )
}
