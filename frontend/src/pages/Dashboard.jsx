import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts'
import { AlertTriangle, CheckCircle2, ClipboardList, Inbox, RotateCcw, Search, Wrench } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import AiSuggestion from '../components/AiSuggestion.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import {
  ACTION_TYPES,
  REPORT_STATUSES,
  REVIEW_STATUSES,
  SITE_TYPES,
  STATUS_COLOURS,
  STATUS_TRANSITIONS,
} from '../utils/constants.js'

// F3 dashboard, F4 verification workflow and F5 action tracking.
// No sign-in exists in the prototype, so reviewer and officer tools are
// shown together and labelled as a demo (architecture §3).

const DEMO_OFFICERS = ['officer-1', 'officer-2', 'officer-3']

function SummaryCard({ Icon, label, value, tone }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className={`flex items-center gap-2 text-sm font-medium ${tone}`}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0">{label}</span>
      </div>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  )
}

function ChartCard({ title, description, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="font-semibold">{title}</h2>
      <p className="text-sm text-slate-600">{description}</p>
      <div className="mt-3 h-64">{children}</div>
    </section>
  )
}

export default function Dashboard() {
  const { t, formatNumber, formatDate, formatDateTime, pick } = useTranslation()
  const { reports, areas, areaById, updateReportStatus, assignAction, updateActionStatus, resetDemoData } = useReports()
  const notify = useToast()
  const [statusFilter, setStatusFilter] = useState('needs_review')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)

  const counts = useMemo(() => {
    const byStatus = Object.fromEntries(REPORT_STATUSES.map((s) => [s, 0]))
    reports.forEach((r) => (byStatus[r.status] += 1))
    return byStatus
  }, [reports])

  const awaitingReview = REVIEW_STATUSES.reduce((sum, s) => sum + counts[s], 0)
  const openSites = counts.verified + counts.action_assigned

  const statusData = REPORT_STATUSES.map((s) => ({ key: s, name: t(`status.${s}`), value: counts[s] }))
  const siteTypeData = SITE_TYPES.map((type) => ({
    key: type,
    name: t(`siteType.${type}`),
    value: reports.filter((r) => r.siteType === type).length,
  }))
  const timeData = useMemo(() => {
    const byDay = {}
    reports.forEach((r) => {
      const day = r.createdAt.slice(0, 10)
      byDay[day] = (byDay[day] ?? 0) + 1
    })
    // Include days with no reports as zero, so the line does not imply values
    // on days that had none.
    const days = Object.keys(byDay).sort()
    if (days.length === 0) return []
    const result = []
    for (let d = new Date(days[0]); d <= new Date(days[days.length - 1]); d.setUTCDate(d.getUTCDate() + 1)) {
      const day = d.toISOString().slice(0, 10)
      result.push({ day, value: byDay[day] ?? 0 })
    }
    return result
  }, [reports])

  // Raw counts per sample area. Deliberately not combined into a score:
  // the Area Attention Indicator (F10) is a research item (architecture §9).
  const areaRows = areas.map((area) => {
    const inArea = reports.filter((r) => r.area === area.id)
    const count = (statuses) => inArea.filter((r) => statuses.includes(r.status)).length
    return {
      id: area.id,
      name: pick(area.name),
      awaiting: count(REVIEW_STATUSES),
      open: count(['verified', 'action_assigned']),
      resolved: count(['resolved']),
      total: inArea.length,
    }
  })

  const filtered = reports
    .filter((r) => {
      // Keep the open report visible while it moves through review and action.
      if (statusFilter === 'all' || r.id === selectedId) return true
      if (statusFilter === 'needs_review') return REVIEW_STATUSES.includes(r.status)
      return r.status === statusFilter
    })
    .filter((r) => r.id.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const selected = reports.find((r) => r.id === selectedId) ?? null
  const areaName = (report) =>
    report.area && areaById[report.area] ? pick(areaById[report.area].name) : t('common.unknownArea')

  const run = async (fn, messageKey, params) => {
    try {
      await fn()
      notify(messageKey, params)
    } catch {
      notify('notify.error', null, 'info')
    }
  }

  const tooltipFormatter = (value) => [formatNumber(value), t('dashboard.charts.reports')]
  const axisNumber = (value) => formatNumber(value)

  return (
    <div className="space-y-6">
      <PageHeader title={t('dashboard.title')} intro={t('dashboard.intro')}>
        <button
          type="button"
          onClick={() => window.confirm(t('dashboard.resetConfirm')) && run(resetDemoData, 'notify.dataReset')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-100"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t('dashboard.reset')}
        </button>
      </PageHeader>

      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">{t('dashboard.demoNotice')}</p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard Icon={ClipboardList} label={t('dashboard.cards.total')} value={formatNumber(reports.length)} tone="text-slate-700" />
        <SummaryCard Icon={Inbox} label={t('dashboard.cards.awaiting')} value={formatNumber(awaitingReview)} tone="text-blue-800" />
        <SummaryCard Icon={AlertTriangle} label={t('dashboard.cards.open')} value={formatNumber(openSites)} tone="text-amber-800" />
        <SummaryCard Icon={CheckCircle2} label={t('dashboard.cards.resolved')} value={formatNumber(counts.resolved)} tone="text-green-800" />
      </div>
      <p className="text-sm text-slate-600">{t('dashboard.observationsNote')}</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={t('dashboard.charts.byStatus')} description={t('dashboard.charts.byStatusText')}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusData} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tickFormatter={axisNumber} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
              <Tooltip formatter={tooltipFormatter} />
              <Bar dataKey="value" isAnimationActive={false}>
                {statusData.map((entry) => (
                  <Cell key={entry.key} fill={STATUS_COLOURS[entry.key]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title={t('dashboard.charts.bySiteType')} description={t('dashboard.charts.bySiteTypeText')}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={siteTypeData} margin={{ left: -16, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" interval={0} tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
              <YAxis allowDecimals={false} tickFormatter={axisNumber} />
              <Tooltip formatter={tooltipFormatter} />
              <Bar dataKey="value" fill="#0f766e" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="lg:col-span-2">
          <ChartCard title={t('dashboard.charts.overTime')} description={t('dashboard.charts.overTimeText')}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeData} margin={{ left: -16, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" tickFormatter={(day) => formatDate(day, { day: 'numeric', month: 'short' })} tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tickFormatter={axisNumber} />
                <Tooltip formatter={tooltipFormatter} labelFormatter={(day) => formatDate(day)} />
                <Line type="linear" isAnimationActive={false} dataKey="value" stroke="#0f766e" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4" aria-labelledby="areas-title">
        <h2 id="areas-title" className="font-semibold">{t('dashboard.areas.title')}</h2>
        <p className="text-sm text-slate-600">{t('dashboard.areas.intro')}</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-600">
              <tr>
                <th scope="col" className="py-2 pr-3 font-medium">{t('dashboard.areas.area')}</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">{t('dashboard.cards.awaiting')}</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">{t('dashboard.cards.open')}</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">{t('dashboard.cards.resolved')}</th>
                <th scope="col" className="py-2 pl-3 text-right font-medium">{t('dashboard.areas.total')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {areaRows.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="py-2 pr-3 font-medium">{row.name}</th>
                  <td className="px-3 py-2 text-right">{formatNumber(row.awaiting)}</td>
                  <td className="px-3 py-2 text-right font-semibold text-amber-800">{formatNumber(row.open)}</td>
                  <td className="px-3 py-2 text-right">{formatNumber(row.resolved)}</td>
                  <td className="py-2 pl-3 text-right">{formatNumber(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-600">{t('dashboard.areas.note')}</p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white" aria-labelledby="reports-title">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="reports-title" className="font-semibold">{t('dashboard.table.title')}</h2>
            <p className="text-sm text-slate-600">{t('dashboard.table.intro')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="status-filter">{t('dashboard.table.filter')}</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white p-2 text-sm"
            >
              <option value="needs_review">{t('dashboard.table.needsReview')}</option>
              <option value="all">{t('dashboard.table.all')}</option>
              {REPORT_STATUSES.map((s) => (
                <option key={s} value={s}>{t(`status.${s}`)}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <label className="sr-only" htmlFor="report-search">{t('dashboard.table.search')}</label>
              <input
                id="report-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('dashboard.table.search')}
                className="w-40 rounded-lg border border-slate-300 py-2 pl-8 pr-2 text-sm"
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-600">{t('dashboard.table.empty')}</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {filtered.map((report) => (
              <li key={report.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(report.id === selectedId ? null : report.id)}
                  aria-expanded={report.id === selectedId}
                  className={`flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left hover:bg-slate-50 ${
                    report.id === selectedId ? 'bg-teal-50' : ''
                  }`}
                >
                  <span className="font-mono text-sm font-semibold">{report.id}</span>
                  <span className="min-w-0 flex-1 text-sm">
                    {t(`siteType.${report.siteType}`)} · {areaName(report)}
                  </span>
                  <span className="text-sm text-slate-600">{formatDate(report.createdAt)}</span>
                  <StatusBadge status={report.status} />
                </button>
                {report.id === selectedId && selected && (
                  <ReportDetail
                    report={selected}
                    areaName={areaName(selected)}
                    onStatus={(status) =>
                      run(() => updateReportStatus(selected.id, status), 'notify.statusUpdated', {
                        id: selected.id,
                        status: t(`status.${status}`),
                      })
                    }
                    onAssign={(action) =>
                      run(() => assignAction(selected.id, action), 'notify.actionAssigned', { id: selected.id })
                    }
                    onActionStatus={(actionId, status) =>
                      run(
                        () => updateActionStatus(selected.id, actionId, status),
                        status === 'done' ? 'notify.resolved' : 'notify.actionUpdated',
                        { id: selected.id },
                      )
                    }
                    formatDateTime={formatDateTime}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function ReportDetail({ report, areaName, onStatus, onAssign, onActionStatus, formatDateTime }) {
  const { t, formatNumber } = useTranslation()
  const [actionType, setActionType] = useState(ACTION_TYPES[0])
  const [assignedTo, setAssignedTo] = useState(DEMO_OFFICERS[0])
  const next = STATUS_TRANSITIONS[report.status]
  const reviewChoices = next.filter((s) => s !== 'action_assigned' && s !== 'resolved')

  return (
    <div className="grid gap-4 border-t border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
      <div className="space-y-3 text-sm">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-slate-500">{t('dashboard.detail.siteType')}</dt>
          <dd>{t(`siteType.${report.siteType}`)}</dd>
          <dt className="text-slate-500">{t('dashboard.detail.area')}</dt>
          <dd>{areaName}</dd>
          <dt className="text-slate-500">{t('dashboard.detail.location')}</dt>
          <dd className="font-mono text-xs">
            {report.lat.toFixed(5)}, {report.lng.toFixed(5)}
          </dd>
          <dt className="text-slate-500">{t('dashboard.detail.reported')}</dt>
          <dd>{formatDateTime(report.createdAt)}</dd>
          <dt className="text-slate-500">{t('dashboard.detail.photo')}</dt>
          <dd>{report.hasPhoto ? t('dashboard.detail.photoNotStored') : t('common.none')}</dd>
          <dt className="text-slate-500">{t('dashboard.detail.note')}</dt>
          <dd className="break-words">{report.description || t('common.none')}</dd>
        </dl>
        <p className="text-xs text-slate-500">{t('dashboard.detail.exactLocationNote')}</p>
        <AiSuggestion suggestion={report.aiSuggestion} />
      </div>

      <div className="space-y-4 text-sm">
        {REVIEW_STATUSES.includes(report.status) && (
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <h3 className="font-semibold">{t('review.title')}</h3>
            <p className="mt-1 text-slate-600">{t('review.help')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {reviewChoices.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => onStatus(status)}
                  className="rounded-lg px-3 py-2 font-semibold text-white hover:opacity-90"
                  style={{ backgroundColor: STATUS_COLOURS[status] }}
                >
                  {t(`review.actions.${status}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        {report.status === 'verified' && (
          <form
            className="rounded-lg border border-slate-200 bg-white p-3"
            onSubmit={(e) => {
              e.preventDefault()
              onAssign({ actionType, assignedTo })
            }}
          >
            <h3 className="flex items-center gap-2 font-semibold">
              <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t('actions.assignTitle')}
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-slate-600">{t('actions.type')}</span>
                <select value={actionType} onChange={(e) => setActionType(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">
                  {ACTION_TYPES.map((type) => (
                    <option key={type} value={type}>{t(`actionType.${type}`)}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-slate-600">{t('actions.assignee')}</span>
                <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">
                  {DEMO_OFFICERS.map((officer, index) => (
                    <option key={officer} value={officer}>{t('actions.demoOfficer', { n: formatNumber(index + 1) })}</option>
                  ))}
                </select>
              </label>
            </div>
            <button type="submit" className="mt-3 rounded-lg bg-teal-700 px-3 py-2 font-semibold text-white hover:bg-teal-800">
              {t('actions.assign')}
            </button>
          </form>
        )}

        {report.actions.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <h3 className="font-semibold">{t('actions.title')}</h3>
            <ul className="mt-2 space-y-3">
              {report.actions.map((action) => (
                <li key={action.id} className="rounded-md bg-slate-50 p-2">
                  <p className="font-medium">
                    {t(`actionType.${action.actionType}`)} ·{' '}
                    {t('actions.demoOfficer', { n: formatNumber(Number(action.assignedTo.split('-')[1])) })}
                  </p>
                  <p className="text-slate-600">
                    {t('actions.statusLabel')}: {t(`actionStatus.${action.status}`)}
                  </p>
                  {action.status !== 'done' && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {action.status === 'assigned' && (
                        <button type="button" onClick={() => onActionStatus(action.id, 'in_progress')} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium hover:bg-slate-100">
                          {t('actions.start')}
                        </button>
                      )}
                      <button type="button" onClick={() => onActionStatus(action.id, 'done')} className="rounded-lg bg-green-700 px-3 py-1.5 font-semibold text-white hover:bg-green-800">
                        {t('actions.markDone')}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {(report.status === 'rejected' || report.status === 'resolved') && (
          <p className="rounded-lg bg-white p-3 text-slate-600">{t(`dashboard.detail.closed.${report.status}`)}</p>
        )}
      </div>
    </div>
  )
}
