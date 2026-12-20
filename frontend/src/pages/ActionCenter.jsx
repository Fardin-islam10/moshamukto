import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Route, Search, SearchX } from 'lucide-react'
import { ClockBadge } from '../components/CleanUpClock.jsx'
import { ScreeningBadge } from '../components/PhotoScreening.jsx'
import ReportDetail from '../components/ReportDetail.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import SiteTypeIcon from '../components/SiteTypeIcon.jsx'
import { EmptyState, PageTitle, PriorityBadge, RealBadge, SampleBadge } from '../components/ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { clockOf } from '../utils/cleanUpClock.js'
import { routeLink, todaysRoute } from '../utils/places.js'
import { PRIORITIES, priorityOf } from '../utils/priority.js'
import { isSetAside, isUnsure, needsReview } from '../utils/screening.js'

// Action Center — report management (F4, F5). Lists every report with its
// status and work priority; selecting one opens review and action tools.
// Used by the open demo (sample data) and by the staff area (real reports).

const ERRORS = {
  status_not_allowed: 'notify.conflict',
  unreachable: 'notify.unreachable',
  photo_invalid: 'report.sendError.photoInvalid',
  photo_too_large: 'report.sendError.photoInvalid',
  reports_too_far_apart: 'samePlace.tooFar',
}

const TABS = [
  { key: 'all', match: () => true },
  { key: 'needs_review', match: needsReview },
  // Real reports only: the AI was not sure, so a person decides first.
  { key: 'ai_unsure', match: isUnsure, realOnly: true },
  // Real reports only: a resident cleared the place and waits for an answer.
  { key: 'resident_cleaned', match: (r) => Boolean(r.residentCleanUps?.some((c) => c.decision === null)), realOnly: true },
  // Real reports only: the photo screening found nothing, and nobody has looked yet.
  { key: 'not_flagged', match: isSetAside, realOnly: true },
  { key: 'verified', match: (r) => r.status === 'verified' },
  { key: 'action_assigned', match: (r) => r.status === 'action_assigned' },
  { key: 'resolved', match: (r) => r.status === 'resolved' },
  { key: 'rejected', match: (r) => r.status === 'rejected' },
]
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }
const FINISHED = 99_999 // closed reports have no days left, so they go last
const newest = (a, b) => b.createdAt.localeCompare(a.createdAt)
const SORTS = {
  deadline: (a, b) => (clockOf(a)?.daysLeft ?? FINISHED) - (clockOf(b)?.daysLeft ?? FINISHED) || newest(a, b),
  priority: (a, b) => (PRIORITY_RANK[priorityOf(a)] ?? 3) - (PRIORITY_RANK[priorityOf(b)] ?? 3) || newest(a, b),
  newest,
}

export default function ActionCenter() {
  const { t, formatNumber, formatDate, pick } = useTranslation()
  const { isSample, canAssign, reports, areaById, updateReportStatus, assignAction, updateActionStatus, decideCleanUp, joinReports } = useReports()
  const notify = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  // Links from the dashboard (?priority= or ?report=) start on "All" so the
  // counts match; otherwise the reviewer's queue is the default view.
  const [tab, setTab] = useState(searchParams.has('priority') || searchParams.has('report') ? 'all' : 'needs_review')
  const [priority, setPriority] = useState(searchParams.get('priority') ?? 'all')
  const [sort, setSort] = useState('deadline')
  const [query, setQuery] = useState('')
  const selectedId = searchParams.get('report')
  const detailRef = useRef(null)

  // A link such as /admin/actions?report=DW-1003 opens that report.
  useEffect(() => {
    if (selectedId && !TABS.find((x) => x.key === tab).match(reports.find((r) => r.id === selectedId) ?? {})) setTab('all')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  const select = (id) => {
    const next = new URLSearchParams(searchParams)
    if (id) next.set('report', id)
    else next.delete('report')
    setSearchParams(next, { replace: true })
    if (id && window.innerWidth < 1024) setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  const areaName = (r) => (r.area && areaById[r.area] ? pick(areaById[r.area].name) : t('common.unknownArea'))

  const rows = useMemo(() => {
    const match = TABS.find((x) => x.key === tab).match
    const q = query.trim().toLowerCase()
    return reports
      .filter((r) => match(r) || r.id === selectedId)
      .filter((r) => priority === 'all' || priorityOf(r) === priority)
      .filter((r) => !q || r.id.toLowerCase().includes(q))
      .sort(SORTS[sort])
  }, [reports, tab, priority, query, sort, selectedId])

  const route = !isSample && canAssign ? todaysRoute(reports) : []
  const selected = reports.find((r) => r.id === selectedId) ?? null

  // Resolves to true when the change was saved.
  const run = async (fn, messageKey, params) => {
    try {
      await fn()
      notify(messageKey, params)
      return true
    } catch (error) {
      notify(ERRORS[error.code] ?? 'notify.error', null, 'info')
      return false
    }
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageTitle title={t('actionCenter.title')} intro={t('actionCenter.intro')}>
        {isSample ? <SampleBadge /> : <RealBadge />}
      </PageTitle>

      {/* Status tabs */}
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-navy-700 dark:bg-navy-900" role="tablist" aria-label={t('actionCenter.tabsLabel')}>
        {TABS.filter((x) => !(x.realOnly && isSample)).map(({ key, match }) => {
          const active = tab === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(key)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active ? 'bg-navy-950 text-white dark:bg-teal-500 dark:text-navy-950' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800'
              }`}
            >
              {t(`actionCenter.tabs.${key}`)}
              <span className={`rounded-full px-1.5 text-xs ${active ? 'bg-white/20' : 'bg-slate-100 dark:bg-navy-800'}`}>
                {formatNumber(reports.filter(match).length)}
              </span>
            </button>
          )
        })}
      </div>

      {tab === 'ai_unsure' && <p className="muted mb-4 max-w-3xl text-sm">{t('screening.unsureList')}</p>}
      {tab === 'not_flagged' && <p className="muted mb-4 max-w-3xl text-sm">{t('screening.setAside')}</p>}

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="relative w-full sm:w-72">
          <label htmlFor="report-search" className="sr-only">{t('dashboard.table.search')}</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input id="report-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('dashboard.table.search')} className="field pl-9" />
        </div>
        <label className="flex flex-col gap-1">
          <span className="label">{t('actionCenter.priorityFilter')}</span>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="field w-auto">
            <option value="all">{t('actionCenter.allPriorities')}</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{t(`priority.${p}`)}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">{t('actionCenter.sort')}</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="field w-auto">
            <option value="deadline">{t('actionCenter.sortDeadline')}</option>
            <option value="priority">{t('actionCenter.sortPriority')}</option>
            <option value="newest">{t('actionCenter.sortNewest')}</option>
          </select>
        </label>
        {route.length > 0 && (
          <a href={routeLink(route)} target="_blank" rel="noreferrer" title={t('actionCenter.routeHelp')} className="btn-dark sm:ml-auto">
            <Route className="h-4 w-4" aria-hidden="true" />
            {t('actionCenter.route', { n: formatNumber(route.length) })}
          </a>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
        <div className="card min-w-0 overflow-hidden">
          {rows.length === 0 ? (
            <EmptyState
              Icon={SearchX}
              title={t(reports.length === 0 ? 'staff.noReports' : 'dashboard.table.empty')}
              text={t(reports.length === 0 ? 'staff.noReportsText' : 'actionCenter.emptyText')}
            />
          ) : (
            <>
              {/* Table (tablet and desktop) */}
              <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-canvas text-xs text-slate-500 dark:border-navy-700 dark:bg-navy-950 dark:text-slate-400">
                  <tr>
                    <th scope="col" className="px-3 py-3 font-medium">{t('actionCenter.cols.id')}</th>
                    <th scope="col" className="px-3 py-3 font-medium">{t('actionCenter.cols.category')}</th>
                    <th scope="col" className="px-3 py-3 font-medium">{t('actionCenter.cols.location')}</th>
                    <th scope="col" className="px-3 py-3 font-medium">{t('actionCenter.cols.date')}</th>
                    <th scope="col" className="px-3 py-3 font-medium">{t('actionCenter.cols.status')}</th>
                    <th scope="col" className="px-3 py-3 font-medium">{t('actionCenter.cols.priority')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                  {rows.map((r) => {
                    const active = r.id === selectedId
                    return (
                      <tr
                        key={r.id}
                        onClick={() => select(active ? null : r.id)}
                        className={`cursor-pointer transition-colors ${active ? 'bg-teal-500/10' : 'hover:bg-slate-50 dark:hover:bg-navy-800/60'}`}
                      >
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              select(active ? null : r.id)
                            }}
                            aria-pressed={active}
                            className="whitespace-nowrap font-mono text-sm font-semibold text-teal-700 hover:underline dark:text-teal-400"
                          >
                            {r.id}
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <span className="flex items-center gap-2">
                            <SiteTypeIcon type={r.siteType} className="h-4 w-4 shrink-0 text-slate-400" />
                            {t(`siteType.${r.siteType}`)}
                          </span>
                          {(needsReview(r) || isUnsure(r)) && <span className="mt-1.5 block"><ScreeningBadge report={r} /></span>}
                        </td>
                        <td className="px-3 py-3">{areaName(r)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600 dark:text-slate-400">
                          {formatDate(r.createdAt)}
                          <span className="mt-1.5 block"><ClockBadge report={r} /></span>
                        </td>
                        <td className="px-3 py-3"><StatusBadge status={r.status} /></td>
                        <td className="px-3 py-3"><PriorityBadge priority={priorityOf(r)} /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              </div>

              {/* Cards (mobile) */}
              <ul className="divide-y divide-slate-100 md:hidden dark:divide-navy-800">
                {rows.map((r) => {
                  const active = r.id === selectedId
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => select(active ? null : r.id)}
                        aria-pressed={active}
                        className={`flex w-full flex-col gap-2 px-4 py-3 text-left ${active ? 'bg-teal-500/10' : ''}`}
                      >
                        <span className="flex w-full items-center justify-between gap-2">
                          <span className="font-mono text-sm font-semibold">{r.id}</span>
                          <PriorityBadge priority={priorityOf(r)} />
                        </span>
                        <span className="text-sm">
                          {t(`siteType.${r.siteType}`)} · {areaName(r)} · {formatDate(r.createdAt)}
                        </span>
                        <span className="flex flex-wrap gap-2 self-start">
                          <StatusBadge status={r.status} />
                          <ClockBadge report={r} />
                          {(needsReview(r) || isUnsure(r)) && <ScreeningBadge report={r} />}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
          <p className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-navy-700 dark:text-slate-400">{t('priority.explainer')}</p>
        </div>

        <div ref={detailRef} className="scroll-mt-28 lg:sticky lg:top-24">
          {selected ? (
            <ReportDetail
              key={selected.id}
              report={selected}
              areaName={areaName(selected)}
              onClose={() => select(null)}
              onStatus={(status, note) =>
                run(() => updateReportStatus(selected.id, status, note), 'notify.statusUpdated', { id: selected.id, status: t(`status.${status}`) })
              }
              onOpen={select}
              onDecide={(cleanUpId, decision) =>
                run(() => decideCleanUp(cleanUpId, decision), decision === 'confirmed' ? 'notify.resolved' : 'notify.askedAgain', { id: selected.id })
              }
              onJoin={async (id, mainId) => {
                const done = await run(() => joinReports(id, mainId), mainId ? 'notify.joined' : 'notify.separated', { id, main: mainId })
                if (done && mainId) select(mainId)
              }}
              onAssign={(action) => run(() => assignAction(selected.id, action), 'notify.actionAssigned', { id: selected.id })}
              onActionStatus={(actionId, status, photo) =>
                run(() => updateActionStatus(selected.id, actionId, status, photo), status === 'done' ? 'notify.resolved' : 'notify.actionUpdated', { id: selected.id })
              }
            />
          ) : (
            <div className="card hidden lg:block">
              <EmptyState title={t('actionCenter.noSelection.title')} text={t('actionCenter.noSelection.text')} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
