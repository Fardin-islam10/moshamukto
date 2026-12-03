import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'
import { AlertCircle, Camera, CheckCircle2, ImagePlus, LocateFixed, MapPin, Send, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import { MapAttribution, TranslatedZoomControl, OSM_ATTRIBUTION, OSM_TILE_URL, nearestArea } from '../components/MapControls.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { MAP_CENTRE, MAP_ZOOM, MAX_NOTE_LENGTH, MAX_PHOTO_MB, SITE_TYPES } from '../utils/constants.js'

// F1 — Citizen report form. In the prototype the photo stays on the device
// (preview only) and the report is saved in this browser.

const EMPTY_FORM = { photo: null, location: null, siteType: '', note: '' }

function validate(form) {
  // Errors are translation keys, so they re-render if the language changes.
  const errors = {}
  if (!form.photo) errors.photo = 'validation.photoRequired'
  if (!form.location) errors.location = 'validation.locationRequired'
  if (!form.siteType) errors.siteType = 'validation.siteTypeRequired'
  if (form.note.length > MAX_NOTE_LENGTH) errors.note = 'validation.noteTooLong'
  return errors
}

function ClickToPick({ onPick }) {
  useMapEvents({ click: (event) => onPick({ lat: event.latlng.lat, lng: event.latlng.lng, source: 'map' }) })
  return null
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
    update('photo', { name: file.name, url: URL.createObjectURL(file) })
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

  if (submitted) {
    const area = nearestArea(areas, submitted.lat, submitted.lng)
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-white p-6 text-center sm:p-10">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold">{t('report.success.title')}</h1>
        <p className="mt-2 text-slate-600">{t('report.success.text')}</p>
        <dl className="mt-6 grid gap-3 rounded-lg bg-slate-50 p-4 text-left text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">{t('report.success.id')}</dt>
            <dd className="font-mono text-lg font-semibold">{submitted.id}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('report.success.status')}</dt>
            <dd className="font-semibold">{t('citizenStatus.submitted')}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500">{t('report.success.area')}</dt>
            <dd className="font-semibold">{area ? pick(area.name) : t('common.unknownArea')}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-slate-500">{t('report.success.statusNote')}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/map" className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800">
            {t('report.success.viewMap')}
          </Link>
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-800 hover:bg-slate-100"
          >
            {t('report.success.another')}
          </button>
        </div>
      </div>
    )
  }

  const errorCount = Object.values(errors).filter(Boolean).length
  const fieldError = (field) =>
    errors[field] && (
      <p id={`${ids[field]}-error`} className="mt-2 flex items-start gap-1.5 text-sm font-medium text-red-700">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {t(errors[field], { max: formatNumber(MAX_NOTE_LENGTH) })}
      </p>
    )

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t('report.title')} intro={t('report.intro')} />

      <form noValidate onSubmit={onSubmit} className="space-y-6">
        {errorCount > 0 && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {t(errorCount === 1 ? 'validation.summaryOne' : 'validation.summary', { count: formatNumber(errorCount) })}
          </div>
        )}

        {/* 1. Photo */}
        <fieldset className="rounded-xl border border-slate-200 bg-white p-5">
          <legend className="px-1 font-semibold">
            {t('report.photo.label')} <span className="text-red-700">*</span>
          </legend>
          <p className="text-sm text-slate-600">{t('report.photo.help')}</p>
          {form.photo ? (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <img src={form.photo.url} alt={t('report.photo.previewAlt')} className="h-40 w-full rounded-lg object-cover sm:w-56" />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-100"
                >
                  <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t('report.photo.change')}
                </button>
                <button
                  type="button"
                  onClick={() => update('photo', null)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t('report.photo.remove')}
                </button>
              </div>
            </div>
          ) : (
            <button
              id={ids.photo}
              type="button"
              onClick={() => fileInput.current?.click()}
              aria-describedby={errors.photo ? `${ids.photo}-error` : undefined}
              className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-4 py-8 text-slate-700 hover:border-teal-600 hover:bg-teal-50"
            >
              <Camera className="h-8 w-8 text-teal-700" aria-hidden="true" />
              <span className="font-medium">{t('report.photo.add')}</span>
            </button>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={onPhotoChange}
          />
          {photoError && (
            <p className="mt-2 text-sm font-medium text-red-700">{t(photoError, { max: formatNumber(MAX_PHOTO_MB) })}</p>
          )}
          {fieldError('photo')}
          <p className="mt-3 text-xs text-slate-500">{t('report.photo.privacy')}</p>
        </fieldset>

        {/* 2. Location */}
        <fieldset className="rounded-xl border border-slate-200 bg-white p-5">
          <legend className="px-1 font-semibold">
            {t('report.location.label')} <span className="text-red-700">*</span>
          </legend>
          <p className="text-sm text-slate-600">{t('report.location.help')}</p>
          <button
            id={ids.location}
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            aria-describedby={errors.location ? `${ids.location}-error` : undefined}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            <LocateFixed className="h-4 w-4 shrink-0" aria-hidden="true" />
            {locating ? t('report.location.locating') : t('report.location.useMine')}
          </button>
          {geoError && <p className="mt-2 text-sm font-medium text-amber-800">{t(geoError)}</p>}

          <div className="mt-4 h-64 overflow-hidden rounded-lg border border-slate-200 sm:h-72">
            <MapContainer center={MAP_CENTRE} zoom={MAP_ZOOM} zoomControl={false} attributionControl={false} ref={setMap} className="h-full w-full">
              <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
              <TranslatedZoomControl />
              <MapAttribution />
              <ClickToPick onPick={setLocation} />
              {form.location && (
                <CircleMarker
                  center={[form.location.lat, form.location.lng]}
                  radius={10}
                  pathOptions={{ color: '#0f766e', fillColor: '#14b8a6', fillOpacity: 0.7, weight: 3 }}
                />
              )}
            </MapContainer>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-700" aria-live="polite">
            <MapPin className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
            {form.location
              ? t(form.location.source === 'gps' ? 'report.location.fromGps' : 'report.location.fromMap')
              : t('report.location.none')}
          </p>
          {fieldError('location')}
        </fieldset>

        {/* 3. Site type */}
        <fieldset className="rounded-xl border border-slate-200 bg-white p-5">
          <legend className="px-1 font-semibold">
            {t('report.siteType.label')} <span className="text-red-700">*</span>
          </legend>
          <div
            id={ids.siteType}
            tabIndex={-1}
            role="radiogroup"
            aria-describedby={errors.siteType ? `${ids.siteType}-error` : undefined}
            className="mt-2 grid gap-2 sm:grid-cols-2"
          >
            {SITE_TYPES.map((type) => (
              <label
                key={type}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                  form.siteType === type ? 'border-teal-600 bg-teal-50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="siteType"
                  value={type}
                  checked={form.siteType === type}
                  onChange={() => update('siteType', type)}
                  className="mt-1 accent-teal-700"
                />
                <span className="min-w-0">
                  <span className="block font-medium">{t(`siteType.${type}`)}</span>
                  <span className="block text-sm text-slate-600">{t(`siteTypeHint.${type}`)}</span>
                </span>
              </label>
            ))}
          </div>
          {fieldError('siteType')}
        </fieldset>

        {/* 4. Note */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <label htmlFor={ids.note} className="font-semibold">
            {t('report.note.label')} <span className="font-normal text-slate-500">({t('common.optional')})</span>
          </label>
          <textarea
            id={ids.note}
            rows={3}
            value={form.note}
            onChange={(event) => update('note', event.target.value)}
            placeholder={t('report.note.placeholder')}
            aria-describedby={`${ids.note}-count${errors.note ? ` ${ids.note}-error` : ''}`}
            className="mt-2 w-full rounded-lg border border-slate-300 p-3 focus:border-teal-600"
          />
          <p
            id={`${ids.note}-count`}
            className={`text-right text-xs ${form.note.length > MAX_NOTE_LENGTH ? 'text-red-700' : 'text-slate-500'}`}
          >
            {t('report.note.count', { count: formatNumber(form.note.length), max: formatNumber(MAX_NOTE_LENGTH) })}
          </p>
          {fieldError('note')}
        </div>

        <div className="rounded-xl bg-slate-100 p-4 text-sm text-slate-700">{t('report.consent')}</div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-lg font-semibold text-white hover:bg-teal-800 disabled:opacity-60 sm:w-auto"
        >
          <Send className="h-5 w-5 shrink-0" aria-hidden="true" />
          {submitting ? t('report.submitting') : t('report.submit')}
        </button>
      </form>
    </div>
  )
}
