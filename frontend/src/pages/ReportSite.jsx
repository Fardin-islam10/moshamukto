import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'
import { AlertCircle, CheckCircle2, Info, LoaderCircle, LocateFixed, Lock, MapPin, Send } from 'lucide-react'
import FormStep from '../components/FormStep.jsx'
import { MapAttribution, TranslatedZoomControl, OSM_ATTRIBUTION, OSM_TILE_URL, nearestArea } from '../components/MapControls.jsx'
import PhotoStep from '../components/PhotoStep.jsx'
import ReportSent from '../components/ReportSent.jsx'
import SiteTypeIcon from '../components/SiteTypeIcon.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { checkPhoto, submitReport, wakeForReport } from '../services/api.js'
import { rememberReport } from '../utils/savedReports.js'
import { BANGLADESH_BOUNDS, MAP_CENTRE, MAP_ZOOM, MAX_NOTE_LENGTH, SITE_TYPES } from '../utils/constants.js'

// F1 — Citizen report form. Sends the photo and details to the API.
// Contact details are deliberately not collected, to keep personal data to a
// minimum: residents follow their report with a private code instead.

const EMPTY_FORM = { photo: null, location: null, siteType: '', note: '' }

// What to tell the resident for each API error code. Anything else is 'unexpected'.
const SEND_ERRORS = {
  unreachable: 'report.sendError.unreachable',
  photo_invalid: 'report.sendError.photoInvalid',
  photo_too_large: 'report.sendError.photoInvalid',
  too_many_requests: 'report.sendError.tooMany',
}

const insideBangladesh = ({ lat, lng }) =>
  lat >= BANGLADESH_BOUNDS.south && lat <= BANGLADESH_BOUNDS.north && lng >= BANGLADESH_BOUNDS.west && lng <= BANGLADESH_BOUNDS.east

// Photos the AI recognises nothing in are not accepted; residents can try another.
const PHOTO_CHECK_ERRORS = { checking: 'validation.photoChecking', rejected: 'validation.photoRejected' }

function validate(form, photoCheck) {
  // Errors are translation keys, so they re-render if the language changes.
  // Order matches the order of the steps on the page.
  const errors = {}
  if (!form.photo) errors.photo = 'validation.photoRequired'
  else if (PHOTO_CHECK_ERRORS[photoCheck]) errors.photo = PHOTO_CHECK_ERRORS[photoCheck]
  if (!form.siteType) errors.siteType = 'validation.siteTypeRequired'
  if (form.note.length > MAX_NOTE_LENGTH) errors.note = 'validation.noteTooLong'
  if (!form.location) errors.location = 'validation.locationRequired'
  else if (!insideBangladesh(form.location)) errors.location = 'validation.locationOutside'
  return errors
}

function ClickToPick({ onPick }) {
  useMapEvents({ click: (event) => onPick({ lat: event.latlng.lat, lng: event.latlng.lng, source: 'map' }) })
  return null
}

export default function ReportSite() {
  const { t, formatNumber, pick } = useTranslation()
  const { areas } = useReports()
  const [form, setForm] = useState(EMPTY_FORM)
  const [photoCheck, setPhotoCheck] = useState(null) // 'checking' or the answer of checkPhoto
  const latestPhoto = useRef(null)
  const [errors, setErrors] = useState({})
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [slow, setSlow] = useState(false)
  const [sendError, setSendError] = useState(null)
  const [submitted, setSubmitted] = useState(null)
  const [map, setMap] = useState(null)
  const ids = { photo: useId(), location: useId(), siteType: useId(), note: useId() }

  useEffect(wakeForReport, [])

  // After a few seconds, explain why sending is taking a while.
  useEffect(() => {
    if (!submitting) return
    const timer = setTimeout(() => setSlow(true), 5000)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [submitting])

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const choosePhoto = async (photo) => {
    latestPhoto.current = photo
    update('photo', photo)
    setPhotoCheck(photo && 'checking')
    if (!photo) return
    const result = await checkPhoto(photo.blob)
    if (latestPhoto.current !== photo) return // the resident has already chosen another
    setPhotoCheck(result)
    setErrors((current) => ({ ...current, photo: undefined }))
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
    const found = validate(form, photoCheck)
    setErrors(found)
    const firstError = Object.keys(found)[0]
    if (firstError) {
      document.getElementById(ids[firstError])?.focus()
      return
    }
    setSubmitting(true)
    setSendError(null)
    try {
      const details = {
        lat: form.location.lat,
        lng: form.location.lng,
        siteType: form.siteType,
        area: nearestArea(areas, form.location.lat, form.location.lng)?.id,
      }
      const saved = await submitReport({ ...details, photo: form.photo.blob, description: form.note })
      const remembered = rememberReport({ ...details, ...saved })
      setSubmitted({ ...details, ...saved, remembered })
      window.scrollTo({ top: 0 })
    } catch (error) {
      // The form keeps everything, so the resident can simply try again.
      if (error.code === 'photo_not_recognised') {
        setPhotoCheck('rejected')
        setErrors({ photo: PHOTO_CHECK_ERRORS.rejected })
        document.getElementById(ids.photo)?.focus()
        return
      }
      setSendError(SEND_ERRORS[error.code] ?? 'report.sendError.unexpected')
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    latestPhoto.current = null
    setForm(EMPTY_FORM)
    setPhotoCheck(null)
    setErrors({})
    setSendError(null)
    setSubmitted(null)
  }

  if (submitted) {
    return <ReportSent report={submitted} area={areas.find((a) => a.id === submitted.area)} onAnother={reset} />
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
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('report.title')}</h1>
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

          <PhotoStep id={ids.photo} photo={form.photo} check={photoCheck} error={fieldError('photo')} onChange={choosePhoto} />

          {/* 2. Category */}
          <FormStep n={2} title={t('report.siteType.label')} required>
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
          </FormStep>

          {/* 3. Description */}
          <FormStep n={3} title={t('report.note.label')}>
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
          </FormStep>

          {/* 4. Location */}
          <FormStep n={4} title={t('report.location.label')} required>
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
          </FormStep>

          <div className="card p-5 sm:p-6">
            {sendError && (
              <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-coral-600/30 bg-coral-600/10 p-4 text-sm font-medium text-coral-600 dark:text-coral-400">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {t(sendError)}
              </p>
            )}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2 text-sm sm:max-w-md">
                <p className="muted">{t('report.consent')}</p>
                <p className="font-medium">{t('report.consentOfficial')}</p>
                {/* A new tab, so a half-finished form is not lost. */}
                <Link to="/about#privacy" target="_blank" className="inline-block font-medium text-teal-700 underline dark:text-teal-400">
                  {t('report.privacyLink')}
                </Link>
              </div>
              <button type="submit" disabled={submitting} className="btn-primary h-12 shrink-0 px-6 text-base">
                {submitting ? (
                  <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-5 w-5" aria-hidden="true" />
                )}
                {submitting ? t('report.submitting') : t('report.submit')}
              </button>
            </div>
            <p role="status" className={slow ? 'mt-4 text-sm font-medium' : 'sr-only'}>
              {slow && t('report.slow')}
            </p>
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
