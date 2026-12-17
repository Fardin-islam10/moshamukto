import { Check, X } from 'lucide-react'
import PrivatePhoto from './PrivatePhoto.jsx'
import { useTranslation } from '../hooks/useTranslation.js'

// Staff see the photo of a resident who cleared the place, and a reviewer
// decides whether it is clean. Confirming it resolves the report.
export default function ResidentPhotoReview({ report, cleanUp, canReview, busy, load, onDecide }) {
  const { t, formatDateTime } = useTranslation()
  const waiting = cleanUp.decision === null
  return (
    <section className={`rounded-xl border p-4 ${waiting ? 'border-teal-500 bg-teal-500/5' : 'border-slate-200 dark:border-navy-700'}`}>
      <h3 className="font-semibold">{t('residentPhoto.title')}</h3>
      <p className="muted mt-0.5 text-xs">{formatDateTime(cleanUp.sentAt)}</p>
      <div className="mt-3">
        <PrivatePhoto photoId={cleanUp.id} load={() => load(cleanUp)} alt={t('residentPhoto.alt', { id: report.id })} />
      </div>
      {!waiting ? (
        <p className="mt-2 text-xs font-medium">{t(`residentPhoto.decision.${cleanUp.decision}`)}</p>
      ) : canReview ? (
        <>
          <p className="muted mt-3">{t('residentPhoto.help')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => onDecide(cleanUp.id, 'confirmed')} className="btn min-h-10 bg-green-700 px-3 text-white hover:bg-green-800">
              <Check className="h-4 w-4" aria-hidden="true" />
              {t('residentPhoto.confirm')}
            </button>
            <button type="button" disabled={busy} onClick={() => onDecide(cleanUp.id, 'not_enough')} className="btn-secondary px-3">
              <X className="h-4 w-4" aria-hidden="true" />
              {t('residentPhoto.refuse')}
            </button>
          </div>
        </>
      ) : (
        <p className="mt-2 text-xs font-medium">{t('residentPhoto.waiting')}</p>
      )}
    </section>
  )
}
