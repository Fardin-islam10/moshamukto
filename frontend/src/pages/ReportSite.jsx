import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Info,
  LocateFixed,
  Lock,
  MapPin,
  ScanSearch,
  Send,
  Trash2,
  Upload,
} from 'lucide-react'
import { MapAttribution, TranslatedZoomControl, OSM_ATTRIBUTION, OSM_TILE_URL, nearestArea } from '../components/MapControls.jsx'
import SiteTypeIcon from '../components/SiteTypeIcon.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { MAP_CENTRE, MAP_ZOOM, MAX_NOTE_LENGTH, MAX_PHOTO_MB, SITE_TYPES } from '../utils/constants.js'

// F1 — Citizen report form. In the prototype the photo stays on the device
// (preview only) and the report is saved in this browser only.
// Contact details are deliberately not collected: nothing in the prototype
// could use them, and the design minimises personal data (docs §14).

const EMPTY_FORM = { photo: null, location: null, siteType: '', note: '' }

function validate(form) {
  // Errors are translation keys, so they re-render if the language changes.
  // Order matches the order of the steps on the page.
  const errors = {}
  if (!form.photo) errors.photo = 'validation.photoRequired'
  if (!form.siteType) errors.siteType = 'validation.siteTypeRequired'
  if (form.note.length > MAX_NOTE_LENGTH) errors.note = 'validation.noteTooLong'
  if (!form.location) errors.location = 'validation.locationRequired'
  return errors
}

function ClickToPick({ onPick }) {
  useMapEvents({ click: (event) => onPick({ lat: event.latlng.lat, lng: event.latlng.lng, source: 'map' }) })
  return null
}

function Step({ n, title, required, children }) {
  const { t, formatNumber } = useTranslation()
  return (
    <fieldset className="card p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-950 text-sm font-semibold text-white dark:bg-teal-500 dark:text-navy-950">
          {formatNumber(n)}
        </span>
        <h2 className="font-semibold">
          {title}{' '}
          {required ? (
            <span className="text-coral-600 dark:text-coral-400">*</span>
          ) : (
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400">({t('common.optional')})</span>
          )}
        </h2>
      </div>
      {children}
    </fieldset>
  )
}

export default function ReportSite() {
  const { t, formatNumber, pick } = useTranslation()
  const { areas, createReport } = useReports()
  const notify = useToast()
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [photoError, setPhotoError] = useState(null)
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(null)
  const [map, setMap] = useState(null)
  const fileInput = useRef(null)
  const ids = { photo: useId(), location: useId(), siteType: useId(), note: useId() }

  // Release the preview URL when the photo changes or the page closes.
  useEffect(() => () => form.photo && URL.revokeObjectURL(form.photo.url), [form.photo])

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const onPhotoChange = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return setPhotoError('validation.photoType')
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) return setPhotoError('validation.photoTooLarge')
    setPhotoError(null)
    update('photo', { name: file.name, size: file.size, url: URL.createObjectURL(file) })
  }

  const setLocation = (location) => {
    update('location', location)
    setGeoError(null)
  }

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) return setGeoError('report.location.unsupported')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        const location = { lat: position.coords.latitude, lng: position.coords.longitude, source: 'gps' }
        setLocation(location)
        map?.setView([location.lat, location.lng], 16)
      },
      (error) => {
        setLocating(false)
        setGeoError(error.code === error.PERMISSION_DENIED ? 'report.location.denied' : 'report.location.failed')
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    const firstError = Object.keys(found)[0]
    if (firstError) {
      document.getElementById(ids[firstError])?.focus()
      return
    }
    setSubmitting(true)
    try {
      const area = nearestArea(areas, form.location.lat, form.location.lng)
      const report = await createReport({
        lat: form.location.lat,
        lng: form.location.lng,
        siteType: form.siteType,
        description: form.note,
        hasPhoto: true,
        area: area?.id,
      })
      setSubmitted(report)
      notify('notify.reportSubmitted', { id: report.id })
      window.scrollTo({ top: 0 })
    } catch {
      notify('notify.error', null, 'info')
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    setForm(EMPTY_FORM)
    setErrors({})
    setSubmitted(null)
  }

  const sizeLabel = (bytes) =>
    bytes >= 1024 * 1024
      ? t('report.photo.sizeMb', { size: formatNumber(Math.round((bytes / 1024 / 1024) * 10) / 10) })
      : t('report.photo.sizeKb', { size: formatNumber(Math.max(1, Math.round(bytes / 1024))) })

  if (submitted) {
    const area = nearestArea(areas, submitted.lat, submitted.lng)
    return (
      <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
        <div className="card p-6 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-700 dark:text-teal-400">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight">{t('report.success.title')}</h1>
          <p className="muted mt-2">{t('report.success.text')}</p>
          <dl className="mt-6 grid gap-4 rounded-xl bg-canvas p-4 text-left text-sm sm:grid-cols-2 dark:bg-navy-950">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">{t('report.success.id')}</dt>
              <dd className="font-mono text-lg font-semibold">{submitted.id}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">{t('report.success.status')}</dt>
              <dd className="font-semibold">{t('citizenStatus.submitted')}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">{t('report.siteType.label')}</dt>
              <dd className="font-semibold">{t(`siteType.${submitted.siteType}`)}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">{t('report.success.area')}</dt>
              <dd className="font-semibold">{area ? pick(area.name) : t('common.unknownArea')}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('report.success.statusNote')}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/map" className="btn-primary">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {t('report.success.viewMap')}
            </Link>
            <Link to={`/track?id=${submitted.id}`} className="btn-secondary">
              {t('report.success.track')}
            </Link>
            <button type="button" onClick={reset} className="btn-ghost">
              {t('report.success.another')}
            </button>
          </div>
        </div>
      </div>
    )
  }

  const errorCount = Object.values(errors).filter(Boolean).length
  const fieldError = (field) =>
    errors[field] && (
      <p id={`${ids[field]}-error`} className="mt-3 flex items-start gap-1.5 text-sm font-medium text-coral-600 dark:text-coral-400">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {t(errors[field], { max: formatNumber(MAX_NOTE_LENGTH) })}
      </p>
    )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 max-w-2xl">
        <p className="eyebrow">{t('report.eyebrow')}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{t('report.title')}</h1>
        <p className="muted mt-2">{t('report.intro')}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <form noValidate onSubmit={onSubmit} className="min-w-0 space-y-5" data-tour="report-form">
          {errorCount > 0 && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-coral-600/30 bg-coral-600/10 p-4 text-sm font-medium text-coral-600 dark:text-coral-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {t(errorCount === 1 ? 'validation.summaryOne' : 'validation.summary', { count: formatNumber(errorCount) })}
            </div>
          )}

          {/* 1. Photo */}
          <Step n={1} title={t('report.photo.label')} required>
            <p className="muted text-sm">{t('report.photo.help')}</p>
            {form.photo ? (
              <div className="mt-4 flex flex-col gap-4 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center dark:border-navy-700">
                <img src={form.photo.url} alt={t('report.photo.previewAlt')} className="h-44 w-full rounded-lg object-cover sm:h-28 sm:w-40" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {t('report.photo.ready')}
                  </p>
                  <p className="mt-1 truncate text-sm">{form.photo.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{sizeLabel(form.photo.size)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => fileInput.current?.click()} className="btn-secondary min-h-9 px-3 py-1.5">
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      {t('report.photo.change')}
                    </button>
                    <button type="button" onClick={() => update('photo', null)} className="btn-ghost min-h-9 px-3 py-1.5 text-coral-600 dark:text-coral-400">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      {t('report.photo.remove')}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                id={ids.photo}
                type="button"
                onClick={() => fileInput.current?.click()}
                aria-describedby={errors.photo ? `${ids.photo}-error` : undefined}
                className={`mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-10 transition-colors hover:border-teal-500 hover:bg-teal-500/5 ${
                  errors.photo ? 'border-coral-600/60' : 'border-slate-300 dark:border-navy-700'
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-700 dark:text-teal-400">
                  <Upload className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="font-semibold">{t('report.photo.add')}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{t('report.photo.formats', { max: formatNumber(MAX_PHOTO_MB) })}</span>
              </button>
            )}
            <input ref={fileInput} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onPhotoChange} />
            {photoError && (
              <p role="alert" className="mt-3 flex items-start gap-1.5 text-sm font-medium text-coral-600 dark:text-coral-400">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {t(photoError, { max: formatNumber(MAX_PHOTO_MB) })}
              </p>
            )}
            {fieldError('photo')}
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-canvas p-3 text-xs text-slate-600 dark:bg-navy-950 dark:text-slate-400">
              <ScanSearch className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              {t('report.photo.analysisNote')}
            </p>
          </Step>

          {/* 2. Category */}
          <Step n={2} title={t('report.siteType.label')} required>
            <div
              id={ids.siteType}
              tabIndex={-1}
              role="radiogroup"
              aria-label={t('report.siteType.label')}
              aria-describedby={errors.siteType ? `${ids.siteType}-error` : undefined}
              className="grid gap-2 sm:grid-cols-2"
            >
              {SITE_TYPES.map((type) => {
                const checked = form.siteType === type
                return (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-500 ${
                      checked ? 'border-teal-500 bg-teal-500/10' : 'border-slate-200 hover:border-slate-300 dark:border-navy-700 dark:hover:border-slate-600'
                    }`}
                  >
                    <input type="radio" name="siteType" value={type} checked={checked} onChange={() => update('siteType', type)} className="sr-only" />
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        checked ? 'bg-teal-500 text-navy-950' : 'bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300'
                      }`}
                    >
                      <SiteTypeIcon type={type} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium">{t(`siteType.${type}`)}</span>
                      <span className="block text-sm text-slate-600 dark:text-slate-400">{t(`siteTypeHint.${type}`)}</span>
                    </span>
                    {checked && <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />}
                  </label>
                )
              })}
            </div>
            {fieldError('siteType')}
          </Step>

          {/* 3. Description */}
          <Step n={3} title={t('report.note.label')}>
            <label htmlFor={ids.note} className="sr-only">
              {t('report.note.label')}
            </label>
            <textarea
              id={ids.note}
              rows={3}
              value={form.note}
              onChange={(event) => update('note', event.target.value)}
              placeholder={t('report.note.placeholder')}
              aria-describedby={`${ids.note}-count${errors.note ? ` ${ids.note}-error` : ''}`}
              className="field"
            />
            <p
              id={`${ids.note}-count`}
              className={`mt-1 text-right text-xs ${form.note.length > MAX_NOTE_LENGTH ? 'text-coral-600 dark:text-coral-400' : 'text-slate-500 dark:text-slate-400'}`}
            >
              {t('report.note.count', { count: formatNumber(form.note.length), max: formatNumber(MAX_NOTE_LENGTH) })}
            </p>
            {fieldError('note')}
          </Step>

          {/* 4. Location */}
          <Step n={4} title={t('report.location.label')} required>
            <p className="muted text-sm">{t('report.location.help')}</p>
            <button
              id={ids.location}
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              aria-describedby={errors.location ? `${ids.location}-error` : undefined}
              className="btn-dark mt-4"
            >
              <LocateFixed className="h-4 w-4" aria-hidden="true" />
              {locating ? t('report.location.locating') : t('report.location.useMine')}
            </button>
            {geoError && (
              <p role="alert" className="mt-2 text-sm font-medium text-amber-800 dark:text-amber-300">
                {t(geoError)}
              </p>
            )}

            <div className={`mt-4 h-64 overflow-hidden rounded-xl border sm:h-80 ${errors.location ? 'border-coral-600/60' : 'border-slate-200 dark:border-navy-700'}`}>
              <MapContainer center={MAP_CENTRE} zoom={MAP_ZOOM} zoomControl={false} attributionControl={false} ref={setMap} className="h-full w-full">
                <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
                <TranslatedZoomControl />
                <MapAttribution />
                <ClickToPick onPick={setLocation} />
                {form.location && (
                  <CircleMarker
                    center={[form.location.lat, form.location.lng]}
                    radius={10}
                    pathOptions={{ color: '#0b1220', fillColor: '#14b8a6', fillOpacity: 0.9, weight: 3 }}
                  />
                )}
              </MapContainer>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-sm" aria-live="polite">
              <MapPin className={`h-4 w-4 shrink-0 ${form.location ? 'text-teal-600' : 'text-slate-400'}`} aria-hidden="true" />
              {form.location ? t(form.location.source === 'gps' ? 'report.location.fromGps' : 'report.location.fromMap') : t('report.location.none')}
            </p>
            {fieldError('location')}
          </Step>

          <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <p className="muted text-sm sm:max-w-md">{t('report.consent')}</p>
            <button type="submit" disabled={submitting} className="btn-primary h-12 shrink-0 px-6 text-base">
              <Send className="h-5 w-5" aria-hidden="true" />
              {submitting ? t('report.submitting') : t('report.submit')}
            </button>
          </div>
        </form>

        {/* Side panel */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <Info className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              {t('report.aside.nextTitle')}
            </h2>
            <ol className="mt-3 space-y-3 text-sm">
              {['review', 'action', 'map'].map((k, i) => (
                <li key={k} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold dark:bg-navy-800">
                    {formatNumber(i + 1)}
                  </span>
                  <span className="muted">{t(`report.aside.next.${k}`)}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <Lock className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              {t('report.aside.privacyTitle')}
            </h2>
            <ul className="muted mt-3 list-disc space-y-2 pl-5 text-sm">
              <li>{t('report.aside.privacy.local')}</li>
              <li>{t('report.aside.privacy.noContact')}</li>
              <li>{t('report.aside.privacy.rounded')}</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
            <p className="font-semibold">{t('report.aside.notCasesTitle')}</p>
            <p className="mt-1">{t('report.aside.notCasesText')}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
