import { Copy, History, Unlink } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { NEARBY_METRES, nearbyReports } from '../utils/places.js'
import { RESIDENT_CLEAN_UP_STATUSES } from '../utils/constants.js'

// Several people may report one place. Staff see reports close by and can join
// them, so the work is done once and every resident follows it.
export default function SamePlace({ report, reports, joined, canReview, busy, onOpen, onJoin }) {
  const { t, formatNumber, formatDate } = useTranslation()
  const nearby = nearbyReports(report, reports)
  const here = joined.filter((r) => r.duplicateOf === report.id)
  if (nearby.length === 0 && here.length === 0) return null
  const free = RESIDENT_CLEAN_UP_STATUSES.includes(report.status) && !report.residentCleanUps.some((c) => c.decision === null)

  return (
    <section className="rounded-xl border border-slate-200 p-4 dark:border-navy-700">
      <h3 className="flex items-center gap-2 font-semibold">
        <Copy className="h-4 w-4" aria-hidden="true" />
        {t('samePlace.title')}
      </h3>
      {here.length > 0 && (
        <>
          <p className="mt-1 font-medium">{t('samePlace.count', { n: formatNumber(here.length + 1) })}</p>
          <ul className="mt-2 space-y-1.5">
            {here.map((other) => (
              <li key={other.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <span className="font-mono">{other.id}</span> · {t(`siteType.${other.siteType}`)} · {formatDate(other.createdAt)}
                </span>
                {canReview && (
                  <button type="button" disabled={busy} onClick={() => onJoin(other.id, null)} className="btn-ghost min-h-9 px-2">
                    <Unlink className="h-4 w-4" aria-hidden="true" />
                    {t('samePlace.separate')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {nearby.length > 0 && (
        <>
          <p className="muted mt-2">{t('samePlace.nearby', { m: formatNumber(NEARBY_METRES) })}</p>
          <ul className="mt-2 space-y-2">
            {nearby.map(({ report: other, metres }) => (
              <li key={other.id} className="rounded-lg bg-canvas p-3 dark:bg-navy-950">
                <button type="button" onClick={() => onOpen(other.id)} className="text-left font-medium text-teal-700 hover:underline dark:text-teal-400">
                  <span className="font-mono">{other.id}</span> · {t(`siteType.${other.siteType}`)}
                </button>
                <p className="muted text-xs">
                  {t('samePlace.distance', { m: formatNumber(metres) })} · {t(`status.${other.status}`)} · {formatDate(other.createdAt)}
                </p>
                {other.status === 'resolved' ? (
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-amber-900 dark:text-amber-200">
                    <History className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {t('samePlace.cameBack')}
                  </p>
                ) : (
                  canReview &&
                  free && (
                    <button type="button" disabled={busy} onClick={() => onJoin(report.id, other.id)} className="btn-secondary mt-2 min-h-9 px-3">
                      {t('samePlace.join', { id: other.id })}
                    </button>
                  )
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
