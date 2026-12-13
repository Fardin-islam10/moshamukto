import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, ImagePlus, ScanSearch, Trash2, Upload } from 'lucide-react'
import FormStep from './FormStep.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { MAX_PHOTO_MB } from '../utils/constants.js'
import { shrinkPhoto } from '../utils/photo.js'

// Step 1 of the report form. `photo` is null or { name, blob, url }.
// `error` is the element shown when the form was submitted without a photo.
export default function PhotoStep({ id, photo, error, onChange }) {
  const { t, formatNumber } = useTranslation()
  const [problem, setProblem] = useState(null)
  const [preparing, setPreparing] = useState(false)
  const input = useRef(null)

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
        <div className="mt-4 flex flex-col gap-4 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center dark:border-navy-700">
          <img src={photo.url} alt={t('report.photo.previewAlt')} className="h-44 w-full rounded-lg object-cover sm:h-28 sm:w-40" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t('report.photo.ready')}
            </p>
            <p className="mt-1 truncate text-sm">{photo.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{sizeLabel(photo.blob.size)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => input.current?.click()} className="btn-secondary min-h-9 px-3 py-1.5">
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
      ) : (
        <button
          id={id}
          type="button"
          disabled={preparing}
          onClick={() => input.current?.click()}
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
      {/* No `capture` attribute, so phones offer both the camera and the gallery. */}
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFile} />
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
