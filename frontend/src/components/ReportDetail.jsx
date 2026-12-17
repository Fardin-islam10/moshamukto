import { useRef, useState } from 'react'
import { Check, MapPin, Navigation, RotateCcw, Wrench, X } from 'lucide-react'
import AiSuggestion from './AiSuggestion.jsx'
import CleanUpClock from './CleanUpClock.jsx'
import AfterPhotoForm from './AfterPhotoForm.jsx'
import PhotoScreening from './PhotoScreening.jsx'
import PrivatePhoto from './PrivatePhoto.jsx'
import ReportPhoto from './ReportPhoto.jsx'
import ResidentPhotoReview from './ResidentPhotoReview.jsx'
import SamePlace from './SamePlace.jsx'
import SiteTypeIcon from './SiteTypeIcon.jsx'
import StatusBadge from './StatusBadge.jsx'
import { PriorityBadge } from './ui.jsx'
import { useReports } from '../context/ReportsContext.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { priorityOf, daysWaiting } from '../utils/priority.js'
import { ACTION_TYPES, MAX_NOTE_LENGTH, REVIEW_STATUSES, STATUS_COLOURS, STATUS_TRANSITIONS } from '../utils/constants.js'

// Review details, reviewer decisions (F4) and action tracking (F5) for one
// report. What the buttons change (sample data or real reports) depends on
// where the reports come from: see ReportsContext and StaffReportsProvider.

const PROGRESS = ['submitted', 'under_review', 'verified', 'action_assigned', 'resolved']

function progressIndex(status) {
  if (status === 'needs_follow_up') return 1
  if (status === 'rejected') return -1
  return PROGRESS.indexOf(status)
}

export default function ReportDetail({ report, areaName, onStatus, onAssign, onActionStatus, onDecide, onJoin, onOpen, onClose }) {
  const { t, formatNumber, formatDateTime } = useTranslation()
  const { isSample, reports, joined, officers, canReview, canAssign, loadPhoto, loadAfterPhoto, loadResidentPhoto } = useReports()
  const [actionType, setActionType] = useState(ACTION_TYPES[0])
  const [chosenOfficer, setChosenOfficer] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  const assignedTo = chosenOfficer ?? officers[0]?.id ?? ''
  const reviewChoices = STATUS_TRANSITIONS[report.status].filter((s) => s !== 'action_assigned' && s !== 'resolved')
  const step = progressIndex(report.status)
  // A resident said that the last clean-up did not work, and it needs a new action.
  const reopened = report.status === 'verified' && report.actions.at(-1)?.residentAnswer === 'not_clean'
  const demoOfficer = (id) => t('actions.demoOfficer', { n: formatNumber(Number(id.split('-')[1])) })

  // One change at a time, so a double click cannot send it twice.
  const once = async (change) => {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    await change()
    sending.current = false
    setBusy(false)
  }

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-slate-200 p-5 dark:border-navy-700">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-400">
          <SiteTypeIcon type={report.siteType} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{report.id}</p>
          <h2 className="font-semibold">{t(`siteType.${report.siteType}`)}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={report.status} />
            <PriorityBadge priority={priorityOf(report)} />
          </div>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="btn-ghost min-h-8 px-2" aria-label={t('common.close')}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Progress */}
      <div className="border-b border-slate-200 px-5 py-4 dark:border-navy-700">
        {step === -1 ? (
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{t('dashboard.detail.closed.rejected')}</p>
        ) : (
          <ol className="flex items-center gap-1" aria-label={t('actionCenter.progress')}>
            {PROGRESS.map((s, i) => (
              <li key={s} className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className={`h-1.5 rounded-full ${i <= step ? 'bg-teal-500' : 'bg-slate-200 dark:bg-navy-700'}`} />
                <span className={`truncate text-[11px] ${i === step ? 'font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>{t(`status.${s}`)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="space-y-5 p-5 text-sm">
        {reopened && (
          <p className="flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 font-medium text-amber-900 dark:text-amber-200">
            <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t('actions.reopened')}
          </p>
        )}
        <CleanUpClock report={report} />
        {!isSample &&
          report.residentCleanUps.map((cleanUp) => (
            <ResidentPhotoReview
              key={cleanUp.id}
              report={report}
              cleanUp={cleanUp}
              canReview={canReview}
              busy={busy}
              load={loadResidentPhoto}
              onDecide={(id, decision) => once(() => onDecide(id, decision))}
            />
          ))}
        {!isSample && report.hasPhoto && <ReportPhoto report={report} load={loadPhoto} />}
        {!isSample && <PhotoScreening report={report} />}
        {/* Review details */}
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt className="text-slate-500 dark:text-slate-400">{t('dashboard.detail.area')}</dt>
          <dd className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {areaName}
          </dd>
          <dt className="text-slate-500 dark:text-slate-400">{t('dashboard.detail.location')}</dt>
          <dd className="font-mono text-xs">
            {report.lat.toFixed(5)}, {report.lng.toFixed(5)}
            {/* Sample places are made up, so there is nowhere to go. */}
            {!isSample && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${report.lat},${report.lng}`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 flex w-fit items-center gap-1.5 font-sans text-sm font-semibold text-teal-700 underline dark:text-teal-400"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                {t('dashboard.detail.directions')}
              </a>
            )}
          </dd>
          <dt className="text-slate-500 dark:text-slate-400">{t('dashboard.detail.reported')}</dt>
          <dd>
            {formatDateTime(report.createdAt)}{' '}
            <span className="text-slate-500 dark:text-slate-400">({t('actionCenter.daysAgo', { days: formatNumber(daysWaiting(report)) })})</span>
          </dd>
          {isSample && (
            <>
              <dt className="text-slate-500 dark:text-slate-400">{t('dashboard.detail.photo')}</dt>
              <dd>{report.hasPhoto ? t('dashboard.detail.photoNotStored') : t('common.none')}</dd>
            </>
          )}
          <dt className="text-slate-500 dark:text-slate-400">{t('dashboard.detail.note')}</dt>
          <dd className="whitespace-pre-line break-words">{report.description || t('common.none')}</dd>
        </dl>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t('dashboard.detail.exactLocationNote')}</p>
        {!isSample && (
          <SamePlace report={report} reports={reports} joined={joined} canReview={canReview} busy={busy} onOpen={onOpen} onJoin={(id, mainId) => once(() => onJoin(id, mainId))} />
        )}
        {isSample && <AiSuggestion suggestion={report.aiSuggestion} />}

        {/* Reviewer decision */}
        {canReview && REVIEW_STATUSES.includes(report.status) && (
          <section className="rounded-xl border border-slate-200 p-4 dark:border-navy-700" data-tour="review">
            <h3 className="font-semibold">{t('review.title')}</h3>
            <p className="muted mt-1">{t(isSample ? 'review.help' : 'review.helpReal')}</p>
            {!isSample && (
              <label className="mt-3 block">
                <span className="label">{t('review.note')}</span>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_NOTE_LENGTH} rows={2} className="field mt-1" />
              </label>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {reviewChoices.map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    once(async () => {
                      if (await onStatus(status, note)) setNote('')
                    })
                  }
                  className="btn min-h-9 px-3 text-white hover:opacity-90"
                  style={{ backgroundColor: STATUS_COLOURS[status] }}
                >
                  {status === 'verified' && <Check className="h-4 w-4" aria-hidden="true" />}
                  {t(`review.actions.${status}`)}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Assign action */}
        {canAssign && report.status === 'verified' && (
          <form
            className="rounded-xl border border-slate-200 p-4 dark:border-navy-700"
            data-tour="assign"
            onSubmit={(e) => {
              e.preventDefault()
              once(() => onAssign({ actionType, assignedTo }))
            }}
          >
            <h3 className="flex items-center gap-2 font-semibold">
              <Wrench className="h-4 w-4" aria-hidden="true" />
              {t('actions.assignTitle')}
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label">{t('actions.type')}</span>
                <select value={actionType} onChange={(e) => setActionType(e.target.value)} className="field mt-1">
                  {ACTION_TYPES.map((type) => (
                    <option key={type} value={type}>{t(`actionType.${type}`)}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label">{t('actions.assignee')}</span>
                <select value={assignedTo} onChange={(e) => setChosenOfficer(e.target.value)} className="field mt-1">
                  {officers.map(({ id, name }) => (
                    <option key={id} value={id}>{name ?? demoOfficer(id)}</option>
                  ))}
                </select>
              </label>
            </div>
            <button type="submit" disabled={busy || !assignedTo} className="btn-primary mt-3">
              {t('actions.assign')}
            </button>
          </form>
        )}

        {/* Action tracking */}
        {report.actions.length > 0 && (
          <section className="rounded-xl border border-slate-200 p-4 dark:border-navy-700" data-tour="actions">
            <h3 className="font-semibold">{t('actions.title')}</h3>
            <ul className="mt-3 space-y-3">
              {report.actions.map((action) => (
                <li key={action.id} className="rounded-lg bg-canvas p-3 dark:bg-navy-950">
                  <p className="font-medium">
                    {t(`actionType.${action.actionType}`)} · {isSample ? demoOfficer(action.assignedTo) : action.assignedTo}
                  </p>
                  <p className="muted mt-0.5 text-xs">
                    {t('actions.statusLabel')}: <span className="font-semibold">{t(`actionStatus.${action.status}`)}</span>
                    {action.completedAt && <> · {formatDateTime(action.completedAt)}</>}
                  </p>
                  {action.hasPhoto && (
                    <div className="mt-3">
                      <p className="label mb-1">{t('actions.afterPhoto')}</p>
                      <PrivatePhoto photoId={action.id} load={() => loadAfterPhoto(action)} alt={t('actions.afterPhotoAlt', { id: report.id })} />
                    </div>
                  )}
                  {!isSample && action.status === 'done' && (
                    <p className="mt-2 text-xs font-medium">{t(`actions.answer.${action.residentAnswer ?? 'none'}`)}</p>
                  )}
                  {canAssign && action.status !== 'done' && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {action.status === 'assigned' && (
                        <button type="button" disabled={busy} onClick={() => once(() => onActionStatus(action.id, 'in_progress'))} className="btn-secondary min-h-9 px-3">
                          {t('actions.start')}
                        </button>
                      )}
                      {isSample ? (
                        <button type="button" disabled={busy} onClick={() => once(() => onActionStatus(action.id, 'done'))} className="btn min-h-9 bg-green-700 px-3 text-white hover:bg-green-800">
                          <Check className="h-4 w-4" aria-hidden="true" />
                          {t('actions.markDone')}
                        </button>
                      ) : (
                        <AfterPhotoForm
                          title={t('actions.finishTitle')}
                          help={t('actions.finishHelp')}
                          sendLabel={t('actions.finish')}
                          busy={busy}
                          onSend={(photo) => once(() => onActionStatus(action.id, 'done', photo))}
                        />
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {report.history && (
          <section>
            <h3 className="font-semibold">{t('staff.history')}</h3>
            <ol className="mt-2 space-y-2 border-l-2 border-slate-200 pl-4 dark:border-navy-700">
              {report.history.map((change) => (
                <li key={change.status + change.changedAt}>
                  <p className="font-medium">
                    {/* Only a resident's "not clean" makes a report verified without a reviewer. */}
                    {t(change.status === 'verified' && !change.changedBy ? 'staff.reopened' : `status.${change.status}`)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {change.changedBy ?? t('staff.resident')} · {formatDateTime(change.changedAt)}
                  </p>
                  {change.note && <p className="mt-0.5 whitespace-pre-line break-words">{change.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}

        {report.status === 'resolved' && (
          <p className="rounded-xl bg-green-600/10 p-3 font-medium text-green-800 dark:text-green-300">{t('dashboard.detail.closed.resolved')}</p>
        )}
      </div>
    </div>
  )
}
