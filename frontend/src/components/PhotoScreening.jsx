import { ScanSearch } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { objectKey, percent, screeningOf, shownObjects } from '../utils/screening.js'

const BADGE = {
  flagged: 'bg-coral-600/10 text-coral-600 ring-coral-600/30 dark:bg-coral-400/15 dark:text-coral-400 dark:ring-coral-400/30',
  unsure: 'bg-amber-500/10 text-amber-800 ring-amber-600/30 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/30',
  not_flagged: 'bg-slate-500/10 text-slate-700 ring-slate-500/30 dark:bg-slate-400/15 dark:text-slate-300 dark:ring-slate-400/30',
  not_screened: 'bg-amber-500/10 text-amber-800 ring-amber-600/30 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/30',
}

export function ScreeningBadge({ report }) {
  const { t } = useTranslation()
  const result = screeningOf(report)
  if (!result) return null
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${BADGE[result]}`}>
      {t(`screening.badge.${result}`)}
    </span>
  )
}

// What the model suggested for a real report, and why.
export default function PhotoScreening({ report }) {
  const { t, formatNumber } = useTranslation()
  const result = screeningOf(report)
  const asPercent = (value) => formatNumber(percent(value))
  return (
    <section className="rounded-xl border border-slate-200 p-4 dark:border-navy-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <ScanSearch className="h-4 w-4" aria-hidden="true" />
          {t('screening.title')}
        </h3>
        <ScreeningBadge report={report} />
      </div>
      {['flagged', 'unsure'].includes(result) && (
        <ul className="mt-3 space-y-1">
          {shownObjects(report.screening).map((d, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span>{t(objectKey(d.object))}</span>
              <span className="text-slate-600 dark:text-slate-400">{t('screening.confidence', { value: asPercent(d.confidence) })}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="muted mt-2">
        {t(`screening.text.${result}`, report.screening ? { value: asPercent(report.screening.threshold) } : undefined)}
      </p>
    </section>
  )
}
