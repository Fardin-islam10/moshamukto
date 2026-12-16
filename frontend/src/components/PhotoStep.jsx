import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Camera, CheckCircle2, ImagePlus, Images, LoaderCircle, ScanSearch, Trash2, Upload } from 'lucide-react'
import FormStep from './FormStep.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { MAX_PHOTO_MB } from '../utils/constants.js'
import { shrinkPhoto } from '../utils/photo.js'

// Newer Android phones offer only the gallery for a plain file input, so phones
// and tablets get one button for each. Computers need just the file picker.
const hasTouchScreen = () => window.matchMedia('(pointer: coarse)').matches

const CHECK_LOOK = {
  checking: [LoaderCircle, 'text-slate-700 dark:text-slate-300'],
  accepted: [CheckCircle2, 'text-teal-700 dark:text-teal-400'],
  rejected: [AlertCircle, 'text-coral-600 dark:text-coral-400'],
  not_screened: [CheckCircle2, 'text-teal-700 dark:text-teal-400'],
}

// What the AI check said about the chosen photo.
function PhotoCheck({ check }) {
  const { t } = useTranslation()
  const [Icon, colour] = CHECK_LOOK[check]
  return (
    <div role="status">
      <p className={`flex items-center gap-1.5 text-sm font-semibold ${colour}`}>
        <Icon className={`h-4 w-4 shrink-0 ${check === 'checking' ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
        {t(`report.photo.check.${check}.title`)}
      </p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t(`report.photo.check.${check}.text`)}</p>
    </div>
  )
}

// Step 1 of the report form. `photo` is null or { name, blob, url }, and `check`
// says how far the AI check of that photo is.
// `error` is the element shown when the form was submitted without a photo.
export default function PhotoStep({ id, photo, check, error, onChange }) {
  const { t, formatNumber } = useTranslation()
  const [problem, setProblem] = useState(null)
  const [preparing, setPreparing] = useState(false)
  const [touch] = useState(hasTouchScreen)
  const gallery = useRef(null)
  const camera = useRef(null)
  const openGallery = () => gallery.current?.click()
  const openCamera = () => camera.current?.click()

  // Release the preview when the photo changes or the page closes.
  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo])

  const onFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return setProblem('validation.photoType')
    setProblem(null)
    setPreparing(true)
    const blob = await shrinkPhoto(file)
    setPreparing(false)
    if (blob.size > MAX_PHOTO_MB * 1024 * 1024) return setProblem('validation.photoTooLarge')
    onChange({ name: file.name, blob, url: URL.createObjectURL(blob) })
  }

  const sizeLabel = (bytes) =>
    bytes >= 1024 * 1024
      ? t('report.photo.sizeMb', { size: formatNumber(Math.round((bytes / 1024 / 1024) * 10) / 10) })
      : t('report.photo.sizeKb', { size: formatNumber(Math.max(1, Math.round(bytes / 1024))) })

  return (
    <FormStep n={1} title={t('report.photo.label')} required>
      <p className="muted text-sm">{t('report.photo.help')}</p>
      {photo ? (
        <div className={`mt-4 flex flex-col gap-4 rounded-xl border p-3 sm:flex-row sm:items-start ${check === 'rejected' ? 'border-coral-600/60' : 'border-slate-200 dark:border-navy-700'}`}>
          <img src={photo.url} alt={t('report.photo.previewAlt')} className="h-44 w-full rounded-lg object-cover sm:h-28 sm:w-40" />
          <div className="min-w-0 flex-1">
            <PhotoCheck check={check} />
            <p className="mt-2 truncate text-xs text-slate-500 dark:text-slate-400">
              {photo.name} ({sizeLabel(photo.blob.size)})
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {touch && (
                <button type="button" onClick={openCamera} className="btn-secondary min-h-9 px-3 py-1.5">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  {t('report.photo.retake')}
                </button>
              )}
              <button
                id={id}
                type="button"
                onClick={openGallery}
                aria-describedby={error ? `${id}-error` : undefined}
                className="btn-secondary min-h-9 px-3 py-1.5"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                {t('report.photo.change')}
              </button>
              <button type="button" onClick={() => onChange(null)} className="btn-ghost min-h-9 px-3 py-1.5 text-coral-600 dark:text-coral-400">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {t('report.photo.remove')}
              </button>
            </div>
          </div>
        </div>
      ) : touch ? (
        <div className={`mt-4 rounded-xl border-2 border-dashed p-4 ${error ? 'border-coral-600/60' : 'border-slate-300 dark:border-navy-700'}`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              id={id}
              type="button"
              disabled={preparing}
              onClick={openCamera}
              aria-describedby={error ? `${id}-error` : undefined}
              className="btn-primary h-14 text-base"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
              {t('report.photo.takePhoto')}
            </button>
            <button type="button" disabled={preparing} onClick={openGallery} className="btn-secondary h-14 text-base">
              <Images className="h-5 w-5" aria-hidden="true" />
              {t('report.photo.fromGallery')}
            </button>
          </div>
          <p role="status" className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
            {t(preparing ? 'report.photo.preparing' : 'report.photo.formats')}
          </p>
        </div>
      ) : (
        <button
          id={id}
          type="button"
          disabled={preparing}
          onClick={openGallery}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-10 transition-colors hover:border-teal-500 hover:bg-teal-500/5 ${
            error ? 'border-coral-600/60' : 'border-slate-300 dark:border-navy-700'
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-700 dark:text-teal-400">
            <Upload className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="font-semibold">{t(preparing ? 'report.photo.preparing' : 'report.photo.add')}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">{t('report.photo.formats')}</span>
        </button>
      )}
      <input ref={gallery} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFile} />
      {/* `capture` opens the back camera directly. */}
      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFile} />
      {problem && (
        <p role="alert" className="mt-3 flex items-start gap-1.5 text-sm font-medium text-coral-600 dark:text-coral-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t(problem, { max: formatNumber(MAX_PHOTO_MB) })}
        </p>
      )}
      {error}
      <p className="mt-4 flex items-start gap-2 rounded-xl bg-canvas p-3 text-xs text-slate-600 dark:bg-navy-950 dark:text-slate-400">
        <ScanSearch className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
        {t('report.photo.analysisNote')}
      </p>
    </FormStep>
  )
}
