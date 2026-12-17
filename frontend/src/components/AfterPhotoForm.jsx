import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Camera, Check, Images, LoaderCircle } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { MAX_PHOTO_MB } from '../utils/constants.js'
import { hasTouchScreen, shrinkPhoto } from '../utils/photo.js'

// Choose or take a photo after the work, look at it, then send it. Used by
// officers who finish an action and by residents who cleared the place themselves.
export default function AfterPhotoForm({ title, help, sendLabel, busy, onSend }) {
  const { t, formatNumber } = useTranslation()
  const [photo, setPhoto] = useState(null) // { blob, url }
  const [problem, setProblem] = useState(null)
  const [touch] = useState(hasTouchScreen)
  const gallery = useRef(null)
  const camera = useRef(null)

  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo])

  const onFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return setProblem('validation.photoType')
    const blob = await shrinkPhoto(file)
    if (blob.size > MAX_PHOTO_MB * 1024 * 1024) return setProblem('validation.photoTooLarge')
    setProblem(null)
    setPhoto({ blob, url: URL.createObjectURL(blob) })
  }

  return (
    <div className="mt-3 w-full border-t border-slate-200 pt-3 dark:border-navy-700">
      <p className="font-medium">{title}</p>
      <p className="muted mt-0.5 text-xs">{help}</p>
      {photo && <img src={photo.url} alt={t('actions.afterPhotoPreview')} className="mt-3 max-h-56 rounded-lg" />}
      <div className="mt-3 flex flex-wrap gap-2">
        {touch && (
          <button type="button" disabled={busy} onClick={() => camera.current?.click()} className="btn-secondary min-h-9 px-3">
            <Camera className="h-4 w-4" aria-hidden="true" />
            {t(photo ? 'report.photo.retake' : 'report.photo.takePhoto')}
          </button>
        )}
        <button type="button" disabled={busy} onClick={() => gallery.current?.click()} className="btn-secondary min-h-9 px-3">
          <Images className="h-4 w-4" aria-hidden="true" />
          {t(photo ? 'report.photo.change' : touch ? 'report.photo.fromGallery' : 'actions.addAfterPhoto')}
        </button>
        {photo && (
          <button type="button" disabled={busy} onClick={() => onSend(photo.blob)} className="btn min-h-9 bg-green-700 px-3 text-white hover:bg-green-800">
            {busy ? <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
            {sendLabel}
          </button>
        )}
      </div>
      <input ref={gallery} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFile} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFile} />
      {problem && (
        <p role="alert" className="mt-3 flex items-start gap-1.5 font-medium text-coral-600 dark:text-coral-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t(problem, { max: formatNumber(MAX_PHOTO_MB) })}
        </p>
      )}
    </div>
  )
}
