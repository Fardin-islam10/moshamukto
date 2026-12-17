import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarDays, Info, MapPin, Users, X } from 'lucide-react'
import CleanUpClock from '../components/CleanUpClock.jsx'
import MapStage from '../components/MapStage.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import SiteTypeIcon from '../components/SiteTypeIcon.jsx'
import { EmptyState, SampleBadge } from '../components/ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { getVerifiedReports } from '../services/api.js'
import { reportedAt } from '../utils/cleanUpClock.js'
import { SITE_TYPES } from '../utils/constants.js'

// F2 — Intelligence map. A public-style view: locations are rounded to about
// 100 m, and no photos, notes or citizen details are shown (architecture §11).
// Real reports (verified ones only, from the API) and sample reports are
// separate views, so sample data can never be mistaken for real reports.

// If real reports arrive later than this (the server was asleep), the map does
// not switch by itself, because the visitor may already be using it.
const AUTO_SWITCH_MS = 4000

const CDC_LINK = 'https://www.cdc.gov/mosquitoes/about/life-cycle-of-aedes-mosquitoes.html'

// state: 'loading' | 'ready' | 'failed'. prompt: arrived soon enough to switch.
function useVerifiedReports() {
  const [result, setResult] = useState({ state: 'loading', reports: [], prompt: false })
  useEffect(() => {
    let cancelled = false
    const started = Date.now()
    getVerifiedReports()
      .then((rows) => {
        if (cancelled) return
        const reports = rows.filter((r) => !r.isSample).map((r, i) => ({ ...r, id: `real-${i}` }))
        setResult({ state: 'ready', reports, prompt: Date.now() - started < AUTO_SWITCH_MS })
      })
      .catch(() => !cancelled && setResult({ state: 'failed', reports: [], prompt: false }))
    return () => {
      cancelled = true
    }
  }, [])
  return result
}

export default function MapPage() {
  const { t, formatNumber, formatDate, pick } = useTranslation()
  const { reports: sampleReports, areas, areaById } = useReports()
  const real = useVerifiedReports()
  const [siteType, setSiteType] = useState('all')
  const [area, setArea] = useState('all')
  const [searchParams] = useSearchParams()
  // /map?report=DW-1025 opens with that report selected (used by the guided tour).
  const [selectedId, setSelectedId] = useState(searchParams.get('report'))
  // The visitor's own choice wins. Otherwise: real reports if there are any, else samples.
  const [chosenView, setChosenView] = useState(searchParams.get('report') ? 'sample' : null)
  const view = chosenView ?? (real.prompt && real.reports.length > 0 ? 'real' : 'sample')
  const isSample = view === 'sample'

  // A rejected report is not a breeding site, so it has no place on the map.
  const reports = useMemo(
    () => (isSample ? sampleReports : real.reports).filter((r) => r.status !== 'rejected'),
    [isSample, sampleReports, real.reports],
  )
  const visible = useMemo(
    () => reports.filter((r) => (siteType === 'all' || r.siteType === siteType) && (area === 'all' || r.area === area)),
    [reports, siteType, area],
  )
  const selected = visible.find((r) => r.id === selectedId) ?? null

  const areaName = (r) => (r.area && areaById[r.area] ? pick(areaById[r.area].name) : t('common.unknownArea'))
  const resetFilters = () => {
    setSiteType('all')
    setArea('all')
  }
  const chooseView = (next) => {
    setChosenView(next)
    setSelectedId(null)
    resetFilters()
  }

  const viewNote =
    real.state === 'loading'
      ? t('map.view.loading')
      : real.state === 'failed'
        ? t('map.view.failed')
        : real.reports.length === 0
          ? t('map.view.none')
          : t(isSample ? 'map.view.sampleNote' : 'map.view.realNote')

  const card = selected && (
    <div className="card p-5" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-400">
            <SiteTypeIcon type={selected.siteType} />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{t(`siteType.${selected.siteType}`)}</p>
            {isSample && <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{selected.id}</p>}
          </div>
        </div>
        <button type="button" onClick={() => setSelectedId(null)} className="btn-ghost px-2" aria-label={t('common.close')}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3">
        <StatusBadge status={selected.status} />
      </div>
      <CleanUpClock report={selected} className="mt-3" />
      <ul className="mt-3 space-y-1.5 text-sm">
        <li className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          {areaName(selected)}
        </li>
        {selected.reports > 1 && (
          <li className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            {t('samePlace.count', { n: formatNumber(selected.reports) })}
          </li>
        )}
        {reportedAt(selected) && (
          <li className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            {t('map.panel.reportedOn', { date: formatDate(reportedAt(selected)) })}
          </li>
        )}
      </ul>
      {isSample && (
        <Link to={`/admin/actions?report=${selected.id}`} className="btn-secondary mt-4 w-full">
          {t('map.panel.open')}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  )

  const overMap = (children) => (
    <div className="absolute inset-0 z-[500] flex items-center justify-center bg-white/75 backdrop-blur-sm dark:bg-navy-950/75">{children}</div>
  )
  const notice =
    !isSample && reports.length === 0
      ? overMap(
          <EmptyState title={t(real.state === 'ready' ? 'map.view.noneTitle' : 'map.view.waitingTitle')} text={viewNote}>
            <button type="button" onClick={() => chooseView('sample')} className="btn-primary">
              {t('map.view.showSample')}
            </button>
          </EmptyState>,
        )
      : visible.length === 0 && reports.length > 0
        ? overMap(
            <EmptyState title={t('map.empty.title')} text={t('map.empty.text')}>
              <button type="button" onClick={resetFilters} className="btn-primary">
                {t('map.resetFilters')}
              </button>
            </EmptyState>,
          )
        : null

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('map.title')}</h1>
          <p className="muted mt-2">{t('map.intro')}</p>
        </div>
        {isSample && <SampleBadge className="self-start sm:self-auto" />}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-white p-1 dark:border-navy-700 dark:bg-navy-900" role="group" aria-label={t('map.view.label')}>
          {['real', 'sample'].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => chooseView(option)}
              className={`min-h-9 rounded-lg px-3 text-sm font-medium transition-colors ${
                view === option
                  ? 'bg-navy-950 text-white dark:bg-teal-500 dark:text-navy-950'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800'
              }`}
            >
              {t(`map.view.${option}`)}
              {option === 'real' && real.state === 'ready' && ` (${formatNumber(real.reports.length)})`}
            </button>
          ))}
        </div>
        <select value={area} onChange={(e) => setArea(e.target.value)} className="field w-auto" aria-label={t('map.areaFilter')}>
          <option value="all">{t('map.allAreas')}</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>{pick(a.name)}</option>
          ))}
        </select>
        <select value={siteType} onChange={(e) => setSiteType(e.target.value)} className="field w-auto" aria-label={t('map.siteTypeFilter')}>
          <option value="all">{t('map.allSiteTypes')}</option>
          {SITE_TYPES.map((type) => (
            <option key={type} value={type}>{t(`siteType.${type}`)}</option>
          ))}
        </select>
        <p className="muted text-sm" role="status">{viewNote}</p>
      </div>

      <MapStage reports={visible} frame={`${view} ${area} ${reports.length > 0}`} selectedId={selected && selectedId} onSelect={setSelectedId} card={card} notice={notice} />

      <div className="mt-4 grid gap-x-8 gap-y-3 text-sm text-slate-600 sm:grid-cols-2 dark:text-slate-400">
        <p>
          {t('clock.why')}{' '}
          <a href={CDC_LINK} target="_blank" rel="noreferrer" className="font-medium text-teal-700 underline dark:text-teal-400">
            {t('clock.source')}
          </a>
        </p>
        <p className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {t('map.disclaimer')} {isSample && t('map.disclaimerSample')}
          </span>
        </p>
      </div>
    </div>
  )
}
