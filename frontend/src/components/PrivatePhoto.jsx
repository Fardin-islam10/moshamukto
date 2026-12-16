import { useEffect, useState } from 'react'
import { ImageOff } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'

// A photo that needs a sign-in or a private code, so a plain image address would
// not work: the file is fetched first and then shown from memory. `photoId` says
// which photo it is, `load` fetches it, and `children` are drawn on top.
export default function PrivatePhoto({ photoId, load, alt, children }) {
  const { t } = useTranslation()
  const [url, setUrl] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    let created = null
    setUrl(null)
    setFailed(false)
    load().then(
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a stored photo never changes
  }, [photoId])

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
        <img src={url} alt={alt} className="max-h-80 max-w-full" />
        {children}
      </span>
    </a>
  )
}
