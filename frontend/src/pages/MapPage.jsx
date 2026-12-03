import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { ArrowRight, CalendarDays, Filter, Info, MapPin, MousePointerClick, X } from 'lucide-react'
import StatusBadge from '../components/StatusBadge.jsx'
import SiteTypeIcon from '../components/SiteTypeIcon.jsx'
import { MapAttribution, TranslatedZoomControl, OSM_ATTRIBUTION, OSM_TILE_URL } from '../components/MapControls.jsx'
import { EmptyState, SampleBadge } from '../components/ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { MAP_CENTRE, MAP_ZOOM, REPORT_STATUSES, SITE_TYPES, STATUS_COLOURS, roundForPublic } from '../utils/constants.js'

// F2 — Intelligence map. A public-style view: locations are rounded to about
// 100 m, and no photos, notes or citizen details are shown (architecture §11).
// All points are synthetic sample data. Clustering is not used: with a few
// dozen points it would hide more than it helps.

const DEFAULT_STATUSES = REPORT_STATUSES.filter((s) => s !== 'rejected')

// Zooms the map to the visible markers when the area filter changes.
function FitToReports({ points, trigger }) {
  const map = useMap()
  useEffect(() => {
    if (!trigger) {
      map.setView(MAP_CENTRE, MAP_ZOOM)
      return
    }
    if (points.length === 0) return
    map.fitBounds(points, { padding: [48, 48], maxZoom: 15 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger])
  return null
}

export default function MapPage() {
  const { t, formatNumber, formatDate, pick } = useTranslation()
  const { reports, areas, areaById } = useReports()
  const [statuses, setStatuses] = useState(DEFAULT_STATUSES)
  const [siteType, setSiteType] = useState('all')
  const [area, setArea] = useState('all')
  const [searchParams] = useSearchParams()
  // /map?report=DW-1025 opens with that report selected (used by the guided tour).
  const [selectedId, setSelectedId] = useState(searchParams.get('report'))

  const visible = useMemo(
    () =>
      reports.filter(
        (r) =>
          statuses.includes(r.status) &&
          (siteType === 'all' || r.siteType === siteType) &&
          (area === 'all' || r.area === area),
      ),
    [reports, statuses, siteType, area],
  )
  const selected = visible.find((r) => r.id === selectedId) ?? null
  const points = visible.map((r) => [roundForPublic(r.lat), roundForPublic(r.lng)])

  const toggleStatus = (status) =>
    setStatuses((list) => (list.includes(status) ? list.filter((s) => s !== status) : [...list, status]))
  const areaName = (r) => (r.area && areaById[r.area] ? pick(areaById[r.area].name) : t('common.unknownArea'))
  const resetFilters = () => {
    setStatuses(DEFAULT_STATUSES)
    setSiteType('all')
    setArea('all')
  }

  const panel = selected ? (
    <div className="card p-5" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-400">
            <SiteTypeIcon type={selected.siteType} />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{t(`siteType.${selected.siteType}`)}</p>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{selected.id}</p>
          </div>
        </div>
        <button type="button" onClick={() => setSelectedId(null)} className="btn-ghost min-h-8 px-2" aria-label={t('common.close')}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-4">
        <StatusBadge status={selected.status} />
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <dt className="sr-only">{t('map.popup.area')}</dt>
          <dd>{areaName(selected)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <dt className="sr-only">{t('map.popup.reported')}</dt>
          <dd>{t('map.panel.reportedOn', { date: formatDate(selected.createdAt) })}</dd>
        </div>
      </dl>
      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('map.panel.privacy')}</p>
      <Link to={`/admin/actions?report=${selected.id}`} className="btn-secondary mt-4 w-full">
        {t('map.panel.open')}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  ) : (
    <div className="card hidden p-5 text-sm lg:block">
      <p className="flex items-center gap-2 font-medium">
        <MousePointerClick className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
        {t('map.panel.emptyTitle')}
      </p>
      <p className="muted mt-1">{t('map.panel.emptyText')}</p>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">{t('map.eyebrow')}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{t('map.title')}</h1>
          <p className="muted mt-2">{t('map.intro')}</p>
        </div>
        <SampleBadge className="self-start sm:self-auto" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        {/* Filters */}
        <aside className="order-2 space-y-5 lg:order-none" aria-label={t('map.filters')}>
          <div className="card space-y-5 p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold">
                <Filter className="h-4 w-4" aria-hidden="true" />
                {t('map.filters')}
              </h2>
              <button type="button" onClick={resetFilters} className="text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
                {t('map.resetFilters')}
              </button>
            </div>

            <div>
              <label htmlFor="area-filter" className="label">{t('map.areaFilter')}</label>
              <select id="area-filter" value={area} onChange={(e) => setArea(e.target.value)} className="field mt-1.5">
                <option value="all">{t('map.allAreas')}</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>{pick(a.name)}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="site-type-filter" className="label">{t('map.siteTypeFilter')}</label>
              <select id="site-type-filter" value={siteType} onChange={(e) => setSiteType(e.target.value)} className="field mt-1.5">
                <option value="all">{t('map.allSiteTypes')}</option>
                {SITE_TYPES.map((type) => (
                  <option key={type} value={type}>{t(`siteType.${type}`)}</option>
                ))}
              </select>
            </div>

            <fieldset>
              <legend className="label">{t('map.legend')}</legend>
              <div className="mt-2 space-y-1">
                {REPORT_STATUSES.map((status) => (
                  <label key={status} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1 text-sm hover:bg-slate-50 dark:hover:bg-navy-800">
                    <input type="checkbox" checked={statuses.includes(status)} onChange={() => toggleStatus(status)} className="h-4 w-4 accent-teal-600" />
                    <span className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white dark:ring-navy-900" style={{ backgroundColor: STATUS_COLOURS[status] }} aria-hidden="true" />
                    <span className="min-w-0">{t(`status.${status}`)}</span>
                  </label>
                ))}
              </div>
              <div className="mt-2 flex gap-3 px-1.5 text-xs">
                <button type="button" className="font-medium text-teal-700 hover:underline dark:text-teal-400" onClick={() => setStatuses(REPORT_STATUSES)}>
                  {t('map.showAll')}
                </button>
                <button type="button" className="font-medium text-teal-700 hover:underline dark:text-teal-400" onClick={() => setStatuses([])}>
                  {t('map.clearAll')}
                </button>
              </div>
            </fieldset>

            <p className="rounded-xl bg-canvas px-3 py-2 text-sm font-medium dark:bg-navy-950" aria-live="polite">
              {t('map.showing', { shown: formatNumber(visible.length), total: formatNumber(reports.length) })}
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{t('map.disclaimer')}</p>
          </div>
        </aside>

        {/* Map + selected report */}
        <div className="order-1 min-w-0 space-y-4 lg:order-none">
          <div className="relative">
            <div className="card h-[60vh] min-h-80 overflow-hidden lg:h-[640px]" data-tour="map">
              <MapContainer center={MAP_CENTRE} zoom={MAP_ZOOM} zoomControl={false} attributionControl={false} className="h-full w-full">
                <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
                <TranslatedZoomControl />
                <MapAttribution />
                <FitToReports points={points} trigger={area === 'all' ? null : area} />
                {visible.map((report) => {
                  const isSelected = report.id === selectedId
                  return (
                    <CircleMarker
                      key={report.id}
                      center={[roundForPublic(report.lat), roundForPublic(report.lng)]}
                      radius={isSelected ? 13 : 9}
                      pathOptions={{
                        color: isSelected ? '#0b1220' : '#ffffff',
                        weight: isSelected ? 4 : 2,
                        fillColor: STATUS_COLOURS[report.status],
                        fillOpacity: 0.95,
                      }}
                      eventHandlers={{ click: () => setSelectedId(report.id) }}
                    >
                      <Tooltip direction="top" offset={[0, -8]}>
                        {t(`siteType.${report.siteType}`)} · {t(`status.${report.status}`)}
                      </Tooltip>
                    </CircleMarker>
                  )
                })}
              </MapContainer>
              {visible.length === 0 && (
                <div className="absolute inset-0 z-[500] flex items-center justify-center bg-white/70 backdrop-blur-sm dark:bg-navy-950/70">
                  <EmptyState title={t('map.empty.title')} text={t('map.empty.text')}>
                    <button type="button" onClick={resetFilters} className="btn-primary">
                      {t('map.resetFilters')}
                    </button>
                  </EmptyState>
                </div>
              )}
            </div>
            {/* Desktop: panel floats over the map */}
            <div className="absolute right-4 top-4 z-[600] hidden w-80 lg:block">{panel}</div>
          </div>
          {/* Mobile / tablet: panel below the map */}
          {selected && <div className="lg:hidden">{panel}</div>}
        </div>
      </div>
    </div>
  )
}
