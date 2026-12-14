import { useEffect, useState } from 'react'
import { ImageOff } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'

// A private photo. It needs the sign-in token, so a plain image address would
// not work: the file is fetched first and then shown from memory.
export default function ReportPhoto({ report, load }) {
  const { t } = useTranslation()
  const [url, setUrl] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    let created = null
    load(report).then(
      (blob) => {
        if (cancelled) return
        created = URL.createObjectURL(blob)
        setUrl(created)
      },
      () => !cancelled && setFailed(true),
    )
    return () => {
      cancelled = true
      if (created) URL.revokeObjectURL(created)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the photo of a report never changes
  }, [report.key])

  if (failed) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-canvas p-4 text-slate-600 dark:bg-navy-950 dark:text-slate-400">
        <ImageOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t('staff.photoFailed')}
      </p>
    )
  }
  if (!url) {
    return (
      <div role="status" className="flex h-56 items-center justify-center rounded-xl bg-slate-100 text-slate-500 motion-safe:animate-pulse dark:bg-navy-800 dark:text-slate-400">
        {t('staff.photoLoading')}
      </div>
    )
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" title={t('staff.photoOpen')} className="block overflow-hidden rounded-xl bg-navy-950">
      <img src={url} alt={t('staff.photoAlt', { id: report.id })} className="max-h-80 w-full object-contain" />
    </a>
  )
}
