import { AttributionControl, ZoomControl } from 'react-leaflet'
import { useTranslation } from '../hooks/useTranslation.js'

// Leaflet's built-in zoom buttons have English tooltips. This version takes
// them from the translation files; the `key` re-creates the control when
// the language changes, because Leaflet does not update them in place.
export function TranslatedZoomControl({ position = 'topleft' }) {
  const { t, language } = useTranslation()
  return (
    <ZoomControl
      key={language}
      position={position}
      zoomInTitle={t('map.zoomIn')}
      zoomOutTitle={t('map.zoomOut')}
    />
  )
}

// Leaflet's default attribution prefix has an English tooltip; this keeps the
// credit to Leaflet without it. Use with <MapContainer attributionControl={false}>.
export function MapAttribution() {
  return <AttributionControl prefix='<a href="https://leafletjs.com">Leaflet</a>' />
}

// OpenStreetMap tiles with the attribution OSM requires. The attribution is a
// legal notice and stays as published by OSM; place names inside the tiles
// come from OSM data and are not translated by the app (architecture §3.1).
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Finds the sample area whose centre is closest to a point (within ~5 km).
export function nearestArea(areas, lat, lng) {
  let best = null
  let bestDistance = Infinity
  for (const area of areas) {
    const [aLat, aLng] = area.centre
    const distance = Math.hypot(aLat - lat, (aLng - lng) * Math.cos((lat * Math.PI) / 180))
    if (distance < bestDistance) {
      best = area
      bestDistance = distance
    }
  }
  return bestDistance < 0.045 ? best : null // 0.045° ≈ 5 km
}
