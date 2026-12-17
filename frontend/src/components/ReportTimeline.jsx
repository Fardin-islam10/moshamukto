import { Check, Circle, Info, MapPin, X } from 'lucide-react'
import CleanUpClock from './CleanUpClock.jsx'
import SiteTypeIcon from './SiteTypeIcon.jsx'
import { SampleBadge } from './ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'

// Citizen-facing stages (architecture §7). Internal statuses map onto them.
const STAGES = ['received', 'under_review', 'verified', 'action_taken']
const STAGE_INDEX = {
  submitted: 0,
  under_review: 1,
  needs_follow_up: 1,
  verified: 2,
  action_assigned: 2,
  resolved: 3,
}
const STATUS_OF_STAGE = {
  received: 'submitted',
  under_review: 'under_review',
  verified: 'verified',
  action_taken: 'resolved',
  not_confirmed: 'rejected',
}

// `report` has { reference, siteType, status, history: [{ status, changedAt }] }.
export default function ReportTimeline({ report, areaName, isSample = false }) {
  const { t, formatDate } = useTranslation()
  const rejected = report.status === 'rejected'
  const current = STAGE_INDEX[report.status] ?? 1
  const dateOf = (stage) => report.history.findLast((change) => change.status === STATUS_OF_STAGE[stage])?.changedAt

  return (
    <div className="card overflow-hidden" data-tour="track-timeline">
      <div className="flex items-start gap-3 border-b border-slate-200 p-5 dark:border-navy-700">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-400">
          <SiteTypeIcon type={report.siteType} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-sm text-slate-500 dark:text-slate-400">{report.reference}</p>
          <p className="font-semibold">{t(`siteType.${report.siteType}`)}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {areaName ?? t('common.unknownArea')}
          </p>
        </div>
        {isSample && <SampleBadge />}
      </div>

      <CleanUpClock report={report} className="mx-5 mt-5" />

      <ol className="p-5">
        {(rejected ? ['received', 'under_review', 'not_confirmed'] : STAGES).map((stage, i, list) => {
          const done = rejected ? true : i <= current
          const isCurrent = rejected ? i === list.length - 1 : i === current
          const date = done && dateOf(stage)
          return (
            <li key={stage} className="relative flex gap-4 pb-6 last:pb-0">
              {i < list.length - 1 && (
                <span
                  className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${done && i < (rejected ? 2 : current) ? 'bg-teal-500' : 'bg-slate-200 dark:bg-navy-700'}`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  stage === 'not_confirmed'
                    ? 'bg-slate-500 text-white'
                    : done
                      ? 'bg-teal-500 text-navy-950'
                      : 'border-2 border-slate-300 bg-white text-slate-300 dark:border-navy-700 dark:bg-navy-900'
                }`}
                aria-hidden="true"
              >
                {stage === 'not_confirmed' ? <X className="h-4 w-4" /> : done ? <Check className="h-4 w-4" /> : <Circle className="h-3 w-3" />}
              </span>
              <div className="min-w-0 pt-1">
                <p className={`font-semibold ${done ? '' : 'text-slate-500 dark:text-slate-400'}`}>
                  {t(`track.stages.${stage}.title`)}
                  {isCurrent && <span className="ml-2 rounded-full bg-teal-500/15 px-2 py-0.5 text-xs font-medium text-teal-800 dark:text-teal-300">{t('track.current')}</span>}
                </p>
                <p className="muted text-sm">{t(`track.stages.${stage}.text`)}</p>
                {date && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{formatDate(date)}</p>}
              </div>
            </li>
          )
        })}
      </ol>

      <p className="flex items-start gap-2 border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-navy-700 dark:text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {t(isSample ? 'track.sampleNote' : 'track.privacyNote')}
      </p>
    </div>
  )
}
