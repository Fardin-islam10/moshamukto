import { useMemo, useState } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { Filter, Info } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { MapAttribution, TranslatedZoomControl, OSM_ATTRIBUTION, OSM_TILE_URL } from '../components/MapControls.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { MAP_CENTRE, MAP_ZOOM, REPORT_STATUSES, SITE_TYPES, STATUS_COLOURS, roundForPublic } from '../utils/constants.js'

// F2 — Interactive map. This is a public-style view, so locations are rounded
// to about 100 m and no photos or citizen details are shown (architecture §11).

const DEFAULT_STATUSES = REPORT_STATUSES.filter((s) => s !== 'rejected')

export default function MapPage() {
  const { t, formatNumber, formatDate, pick } = useTranslation()
  const { reports, areaById } = useReports()
  const [statuses, setStatuses] = useState(DEFAULT_STATUSES)
  const [siteType, setSiteType] = useState('all')

  const visible = useMemo(
    () =>
      reports.filter(
        (r) => statuses.includes(r.status) && (siteType === 'all' || r.siteType === siteType),
      ),
    [reports, statuses, siteType],
  )

  const toggleStatus = (status) =>
    setStatuses((list) => (list.includes(status) ? list.filter((s) => s !== status) : [...list, status]))

  return (
    <div>
      <PageHeader title={t('map.title')} intro={t('map.intro')} />

      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <aside className="order-2 space-y-4 rounded-xl lg:order-none border border-slate-200 bg-white p-4" aria-label={t('map.filters')}>
          <h2 className="flex items-center gap-2 font-semibold">
            <Filter className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t('map.filters')}
          </h2>

          <fieldset>
            <legend className="text-sm font-medium text-slate-700">{t('map.statusFilter')}</legend>
            <div className="mt-2 space-y-1.5">
              {REPORT_STATUSES.map((status) => (
                <label key={status} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={statuses.includes(status)}
                    onChange={() => toggleStatus(status)}
                    className="accent-teal-700"
                  />
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: STATUS_COLOURS[status] }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">{t(`status.${status}`)}</span>
                </label>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <button type="button" className="text-teal-800 underline" onClick={() => setStatuses(REPORT_STATUSES)}>
                {t('map.showAll')}
              </button>
              <button type="button" className="text-teal-800 underline" onClick={() => setStatuses([])}>
                {t('map.clearAll')}
              </button>
            </div>
          </fieldset>

          <div>
            <label htmlFor="site-type-filter" className="text-sm font-medium text-slate-700">
              {t('map.siteTypeFilter')}
            </label>
            <select
              id="site-type-filter"
              value={siteType}
              onChange={(event) => setSiteType(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm"
            >
              <option value="all">{t('map.allSiteTypes')}</option>
              {SITE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`siteType.${type}`)}
                </option>
              ))}
            </select>
          </div>

          <p className="text-sm font-medium text-slate-800" aria-live="polite">
            {t('map.showing', { shown: formatNumber(visible.length), total: formatNumber(reports.length) })}
          </p>
        </aside>

        <div className="order-1 space-y-3 lg:order-none">
          <div className="h-[60vh] min-h-80 overflow-hidden rounded-xl border border-slate-200">
            <MapContainer center={MAP_CENTRE} zoom={MAP_ZOOM} zoomControl={false} attributionControl={false} className="h-full w-full">
              <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
              <TranslatedZoomControl />
              <MapAttribution />
              {visible.map((report) => (
                <CircleMarker
                  key={report.id}
                  center={[roundForPublic(report.lat), roundForPublic(report.lng)]}
                  radius={9}
                  pathOptions={{
                    color: '#ffffff',
                    weight: 2,
                    fillColor: STATUS_COLOURS[report.status],
                    fillOpacity: 0.9,
                  }}
                >
                  <Popup>
                    <div className="space-y-1 text-sm">
                      <p className="font-semibold">{t(`siteType.${report.siteType}`)}</p>
                      <StatusBadge status={report.status} />
                      <p>
                        {t('map.popup.area')}:{' '}
                        {report.area && areaById[report.area] ? pick(areaById[report.area].name) : t('common.unknownArea')}
                      </p>
                      <p>
                        {t('map.popup.reported')}: {formatDate(report.createdAt)}
                      </p>
                      <p className="font-mono text-xs text-slate-500">{report.id}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-sky-50 p-3 text-sm text-sky-950">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{t('map.disclaimer')}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
