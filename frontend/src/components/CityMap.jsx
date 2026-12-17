import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useTheme } from '../context/ThemeContext.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { MAP_COLOURS } from '../utils/constants.js'

// The 3D map (F2): one column per site. Its height is the number of days the
// site has waited and its colour is the state of the 7-day clock; the column
// drops to a flat disc when the site is clean. MapStage shows FlatMap instead
// when this one cannot start (no WebGL, or the map service does not answer).

maplibregl.setWorkerUrl(workerUrl)

const TILES = 'https://tiles.openfreemap.org/planet'
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf'
const START_LIMIT_MS = 15_000
const COUNTRY = { center: [90.35, 23.75], zoom: 6.4, pitch: 0, bearing: 0 }
const TILTED = { pitch: 55, bearing: -18 }

const PALETTE = {
  dark: { land: '#0d1626', green: '#10242b', water: '#0e5a66', minor: '#1a2740', major: '#2c4062', low: '#1b2a44', high: '#4a6a94', text: '#b9c7d8', halo: '#0b1220' },
  light: { land: '#eef2f4', green: '#d5e8dc', water: '#8fd0d6', minor: '#ffffff', major: '#ffffff', low: '#dde4ea', high: '#b4c1ce', text: '#34435a', halo: '#ffffff' },
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const lineWidth = (far, middle, near) => ['interpolate', ['exponential', 1.5], ['zoom'], 10, far, 14, middle, 18, near]
const ofClass = (classes) => ['in', ['get', 'class'], ['literal', classes]]

function mapStyle(theme, language) {
  const c = PALETTE[theme]
  const layer = (id, type, sourceLayer, paint, more = {}) => ({ id, type, source: 'osm', 'source-layer': sourceLayer, paint, ...more })
  const height = ['coalesce', ['get', 'render_height'], 5]

  // MapLibre cannot join Bangla letters correctly, so Bangla names are drawn by
  // the browser as small pictures instead (see drawLabel).
  const names = (id, classes, size, minzoom) =>
    language === 'bn'
      ? layer(id, 'symbol', 'place', {}, {
          minzoom,
          filter: ofClass(classes),
          layout: { 'icon-image': ['concat', `label|${size}|`, ['coalesce', ['get', 'name:bn'], ['get', 'name']]], 'symbol-sort-key': ['get', 'rank'] },
        })
      : layer(id, 'symbol', 'place', { 'text-color': c.text, 'text-halo-color': c.halo, 'text-halo-width': 1.4 }, {
          minzoom,
          filter: ofClass(classes),
          layout: {
            'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']],
            'text-font': ['Noto Sans Regular'],
            'text-size': size,
            'text-max-width': 8,
            'symbol-sort-key': ['get', 'rank'],
          },
        })

  return {
    version: 8,
    glyphs: GLYPHS,
    sources: {
      osm: { type: 'vector', url: TILES },
      columns: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    light: { anchor: 'viewport', color: '#ffffff', intensity: 0.35, position: [1.2, 210, 35] },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': c.land } },
      layer('green', 'fill', 'landcover', { 'fill-color': c.green }),
      layer('park', 'fill', 'park', { 'fill-color': c.green }),
      layer('water', 'fill', 'water', { 'fill-color': c.water }),
      layer('stream', 'line', 'waterway', { 'line-color': c.water, 'line-width': lineWidth(1, 2.5, 12) }),
      layer('minor-roads', 'line', 'transportation', { 'line-color': c.minor, 'line-width': lineWidth(0.3, 1.6, 12) }, { minzoom: 12, filter: ofClass(['minor', 'service', 'tertiary']) }),
      layer('major-roads', 'line', 'transportation', { 'line-color': c.major, 'line-width': lineWidth(0.8, 4, 24) }, { filter: ofClass(['motorway', 'trunk', 'primary', 'secondary']), layout: { 'line-cap': 'round' } }),
      layer('buildings', 'fill-extrusion', 'building', {
        'fill-extrusion-color': ['interpolate', ['linear'], height, 0, c.low, 60, c.high],
        'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, height],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': 0.92,
      }, { minzoom: 13 }),
      { id: 'columns', type: 'fill-extrusion', source: 'columns', paint: { 'fill-extrusion-color': ['get', 'colour'], 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-opacity': 0.92 } },
      names('neighbourhoods', ['suburb', 'quarter', 'neighbourhood'], 12, 12),
      names('towns', ['city', 'town'], 15, 5),
    ],
  }
}

async function drawLabel(map, id, theme) {
  const [kind, size, ...rest] = id.split('|')
  if (kind !== 'label') return
  const text = rest.join('|')
  const font = `600 ${(Number(size) + 2) * 2}px "Anek Bangla Variable", sans-serif`
  await document.fonts.load(font, text).catch(() => {})
  if (map.hasImage(id)) return
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  ctx.font = font
  const width = Math.ceil(ctx.measureText(text).width) + 12
  const height = (Number(size) + 2) * 4
  ctx.canvas.width = width
  ctx.canvas.height = height
  // Changing the canvas size clears the settings, so they are all set here.
  Object.assign(ctx, { font, textBaseline: 'middle', lineJoin: 'round', lineWidth: 6, strokeStyle: PALETTE[theme].halo, fillStyle: PALETTE[theme].text })
  ctx.strokeText(text, 6, height / 2)
  ctx.fillText(text, 6, height / 2)
  map.addImage(id, ctx.getImageData(0, 0, width, height), { pixelRatio: 2 })
}

// Columns keep the same size on screen at every zoom, so only waiting time
// changes their height.
function columns(sites, zoom, theme) {
  const features = sites.map((site) => {
    const shrink = Math.cos((site.lat * Math.PI) / 180)
    const pixel = (40_075_016 * shrink) / (512 * 2 ** zoom) // metres
    const radius = pixel * (site.group === 'clean' ? 9 : 6)
    const ring = Array.from({ length: 25 }, (_, i) => {
      const angle = (i / 24) * 2 * Math.PI
      return [site.lng + (radius * Math.cos(angle)) / (111_320 * shrink), site.lat + (radius * Math.sin(angle)) / 110_540]
    })
    return {
      type: 'Feature',
      properties: { id: site.id, colour: MAP_COLOURS[theme][site.group], height: pixel * Math.max(2, site.level * 8) },
      geometry: { type: 'Polygon', coordinates: [ring] },
    }
  })
  return { type: 'FeatureCollection', features }
}

// `sites`: [{ id, lat, lng, group, level, label }]. `home`: positions to show
// when nothing is selected. `frame` changes when the map should move there.
export default function CityMap({ sites, home, frame, selectedId, tilted, onSelect, onFail }) {
  const { t, language } = useTranslation()
  const { theme } = useTheme()
  const box = useRef(null)
  const mapRef = useRef(null)
  const markers = useRef(new Map())
  const latest = useRef({})
  latest.current = { sites, home, selectedId, tilted, theme, onSelect, onFail }

  const draw = () => {
    const map = mapRef.current
    map?.getSource('columns')?.setData(columns(latest.current.sites, map.getZoom(), latest.current.theme))
  }

  const goHome = (duration = 1800) => {
    const map = mapRef.current
    const { home: points, tilted: tilt } = latest.current
    if (!map || points.length === 0) return
    const { clientWidth: width, clientHeight: height } = box.current
    const bounds = points.reduce((b, point) => b.extend(point), new maplibregl.LngLatBounds(points[0], points[0]))
    const side = width > 640 ? 0.2 : 0.1
    const camera = map.cameraForBounds(bounds, {
      bearing: tilt ? TILTED.bearing : 0,
      maxZoom: 14,
      // A tilted view shows more land from top to bottom, so it needs less space there.
      padding: { top: height * (tilt ? 0.08 : 0.15), bottom: height * (width > 640 ? 0.18 : 0.05), left: width * side, right: width * side },
    })
    if (camera) map.flyTo({ ...camera, pitch: tilt ? TILTED.pitch : 0, duration })
  }

  // The library takes its wording only once, so a new language makes a new map.
  useEffect(() => {
    let map
    const fail = () => latest.current.onFail()
    try {
      map = new maplibregl.Map({
        container: box.current,
        style: mapStyle(latest.current.theme, language),
        ...COUNTRY,
        maxPitch: 68,
        maxBounds: [[84, 18], [97, 29]],
        attributionControl: { compact: box.current.clientWidth < 640 },
        // On a phone one finger scrolls the page and two fingers move the map.
        cooperativeGestures: matchMedia('(pointer: coarse)').matches,
        locale: {
          'AttributionControl.ToggleAttribution': t('map.credits'),
          'Map.Title': t('map.title'),
          'NavigationControl.ResetBearing': t('map.north'),
          'NavigationControl.ZoomIn': t('map.zoomIn'),
          'NavigationControl.ZoomOut': t('map.zoomOut'),
          'CooperativeGesturesHandler.MobileHelpText': t('map.twoFingers'),
          'CooperativeGesturesHandler.WindowsHelpText': t('map.twoFingers'),
          'CooperativeGesturesHandler.MacHelpText': t('map.twoFingers'),
        },
      })
    } catch {
      fail()
      return
    }
    mapRef.current = map
    map.setMissingStyleImageResolver((id) => drawLabel(map, id, latest.current.theme))
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right')

    let started = false
    const limit = setTimeout(() => !started && fail(), START_LIMIT_MS)
    map.on('sourcedata', (event) => {
      if (event.sourceId === 'osm' && event.isSourceLoaded) started = true
    })
    map.on('error', (event) => {
      if (!started && event.sourceId === 'osm') fail()
    })
    map.on('zoom', draw)
    map.on('styledata', draw)
    map.on('click', 'columns', (event) => latest.current.onSelect(event.features[0].properties.id))
    map.on('mouseenter', 'columns', () => (map.getCanvas().style.cursor = 'pointer'))
    map.on('mouseleave', 'columns', () => (map.getCanvas().style.cursor = ''))
    // Opens on the whole country and its rivers, then flies to the reports.
    map.once('load', () => {
      if (latest.current.selectedId) showSelected()
      else goHome(calm() ? 0 : 3800)
    })

    const shown = markers.current
    return () => {
      clearTimeout(limit)
      shown.clear()
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- everything else is read from `latest`
  }, [language])

  const firstTheme = useRef(theme)
  useEffect(() => {
    if (firstTheme.current === theme) return
    firstTheme.current = theme
    mapRef.current?.setStyle(mapStyle(theme, language), { diff: false })
  }, [theme, language])

  const showSelected = () => {
    const site = latest.current.sites.find((s) => s.id === latest.current.selectedId)
    if (site) mapRef.current?.flyTo({ center: [site.lng, site.lat], zoom: 15.2, pitch: latest.current.tilted ? 62 : 0, bearing: latest.current.tilted ? -25 : 0, duration: calm() ? 0 : 2400 })
  }

  // A real button at the foot of every column, so the map also works with a
  // keyboard and a screen reader.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    draw()
    const shown = markers.current
    const wanted = new Set(sites.map((s) => s.id))
    for (const [id, marker] of shown) {
      if (wanted.has(id)) continue
      marker.remove()
      shown.delete(id)
    }
    for (const site of sites) {
      let marker = shown.get(site.id)
      if (!marker) {
        const element = document.createElement('button')
        element.type = 'button'
        element.onclick = (event) => {
          event.stopPropagation()
          latest.current.onSelect(site.id)
        }
        marker = new maplibregl.Marker({ element, pitchAlignment: 'map', rotationAlignment: 'map' }).setLngLat([site.lng, site.lat]).addTo(map)
        shown.set(site.id, marker)
      }
      const element = marker.getElement()
      element.classList.add('map-site')
      element.classList.toggle('is-open', site.group !== 'clean')
      element.style.setProperty('--ripple', MAP_COLOURS[theme][site.group])
      element.setAttribute('aria-label', site.label)
      element.setAttribute('aria-pressed', site.id === selectedId)
      element.title = site.label
    }
  }, [sites, selectedId, theme, language])

  // Moves only when asked: a new choice, or a new set of reports.
  const opened = useRef(false)
  useEffect(() => {
    if (!opened.current) {
      opened.current = true
      return
    }
    if (selectedId) showSelected()
    else goHome()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, frame, tilted])

  return <div ref={box} className="h-full w-full" />
}
