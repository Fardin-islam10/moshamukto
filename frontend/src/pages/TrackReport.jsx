import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Circle, Info, MapPin, Search, SearchX, X } from 'lucide-react'
import SiteTypeIcon from '../components/SiteTypeIcon.jsx'
import { EmptyState, SampleBadge } from '../components/ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'

// Citizen status tracking (F14, prototype). A resident enters a report ID and
// sees what happened to it — the feedback loop that keeps people reporting.
// In the planned system this needs the private status code given at
// submission; in this browser-only prototype the ID alone is enough.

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

function normaliseId(value) {
  const digits = value.trim().toUpperCase().replace(/^DW-?/, '')
  return /^\d+$/.test(digits) ? `DW-${digits}` : value.trim().toUpperCase()
}

export default function TrackReport() {
  const { t, formatDate, pick } = useTranslation()
  const { reports, areaById, loading } = useReports()
  const [searchParams, setSearchParams] = useSearchParams()
  const queryId = searchParams.get('id') ?? ''
  const [input, setInput] = useState(queryId)

  const report = queryId ? reports.find((r) => r.id === normaliseId(queryId)) : null
  const submit = (event) => {
    event.preventDefault()
    if (input.trim()) setSearchParams({ id: normaliseId(input) })
  }

  const action = report?.actions?.[report.actions.length - 1]
  const rejected = report?.status === 'rejected'
  const current = report ? STAGE_INDEX[report.status] ?? 1 : -1
  const dates = report
    ? // Only dates the prototype actually records (no per-status history yet).
      { received: report.createdAt, action_taken: action?.completedAt ?? null }
    : {}

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="eyebrow">{t('track.eyebrow')}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{t('track.title')}</h1>
      <p className="muted mt-2">{t('track.intro')}</p>

      <form onSubmit={submit} className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1">
          <span className="label">{t('track.inputLabel')}</span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('track.placeholder')}
            className="field font-mono"
            autoComplete="off"
            inputMode="text"
          />
        </label>
        <button type="submit" className="btn-primary h-11">
          <Search className="h-4 w-4" aria-hidden="true" />
          {t('track.submit')}
        </button>
      </form>

      <div className="mt-6" aria-live="polite">
        {!queryId ? (
          <p className="muted text-sm">{t('track.hint')}</p>
        ) : loading ? null : !report ? (
          <div className="card">
            <EmptyState Icon={SearchX} title={t('track.notFound.title', { id: normaliseId(queryId) })} text={t('track.notFound.text')} />
          </div>
        ) : (
          <div className="card overflow-hidden" data-tour="track-timeline">
            <div className="flex items-start gap-3 border-b border-slate-200 p-5 dark:border-navy-700">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-400">
                <SiteTypeIcon type={report.siteType} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-sm text-slate-500 dark:text-slate-400">{report.id}</p>
                <p className="font-semibold">{t(`siteType.${report.siteType}`)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {report.area && areaById[report.area] ? pick(areaById[report.area].name) : t('common.unknownArea')}
                </p>
              </div>
              <SampleBadge />
            </div>

            <ol className="p-5">
              {(rejected ? ['received', 'under_review', 'not_confirmed'] : STAGES).map((stage, i, list) => {
                const done = rejected ? true : i <= current
                const isCurrent = rejected ? i === list.length - 1 : i === current
                const date = dates[stage]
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
                      <p className={`font-semibold ${done ? '' : 'text-slate-400 dark:text-slate-500'}`}>
                        {t(`track.stages.${stage}.title`)}
                        {isCurrent && <span className="ml-2 rounded-full bg-teal-500/15 px-2 py-0.5 text-xs font-medium text-teal-800 dark:text-teal-300">{t('track.current')}</span>}
                      </p>
                      <p className="muted text-sm">{t(`track.stages.${stage}.text`)}</p>
                      {date && done && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{formatDate(date)}</p>}
                    </div>
                  </li>
                )
              })}
            </ol>

            <p className="flex items-start gap-2 border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-navy-700 dark:text-slate-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t('track.privacyNote')}
            </p>
          </div>
        )}
      </div>

      <p className="mt-8 text-sm">
        <Link to="/report" className="font-medium text-teal-700 hover:underline dark:text-teal-400">
          {t('track.reportNew')}
        </Link>
      </p>
    </div>
  )
}
