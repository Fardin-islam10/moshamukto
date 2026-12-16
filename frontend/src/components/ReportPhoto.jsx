import { useEffect, useState } from 'react'
import { ImageOff } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { flaggedObjects, objectKey } from '../utils/screening.js'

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
    <a href={url} target="_blank" rel="noreferrer" title={t('staff.photoOpen')} className="flex justify-center overflow-hidden rounded-xl bg-navy-950">
      <span className="relative">
        <img src={url} alt={t('staff.photoAlt', { id: report.id })} className="max-h-80 max-w-full" />
        {/* Where the model saw something. The same objects are listed as text below the photo. */}
        {report.screening?.flagged &&
          flaggedObjects(report.screening).map(({ object, box: [left, top, right, bottom] }, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="absolute rounded-sm border-2 border-amber-400 shadow-[0_0_0_1px_rgb(0_0_0/0.5)]"
              style={{ left: `${left * 100}%`, top: `${top * 100}%`, width: `${(right - left) * 100}%`, height: `${(bottom - top) * 100}%` }}
            >
              <span className="absolute left-0 top-0 whitespace-nowrap bg-amber-400 px-1 text-[11px] font-semibold leading-4 text-navy-950">
                {t(objectKey(object))}
              </span>
            </span>
          ))}
      </span>
    </a>
  )
}
