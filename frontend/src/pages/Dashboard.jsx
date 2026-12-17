import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlarmClock, ArrowRight, CheckCircle2, ClipboardList, Clock, Hourglass, Inbox, ScanSearch, ShieldCheck, Timer } from 'lucide-react'
import StatusBadge from '../components/StatusBadge.jsx'
import SiteTypeIcon from '../components/SiteTypeIcon.jsx'
import { EmptyState, PageTitle, PriorityBadge, RealBadge, SampleBadge, StatCard } from '../components/ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { targetResults } from '../utils/cleanUpClock.js'
import { PRIORITIES, priorityOf } from '../utils/priority.js'
import { dhakaDay, readableDuration, responseTimes } from '../utils/responseTimes.js'
import { aiAgreement } from '../utils/screening.js'
import { REPORT_STATUSES, REVIEW_STATUSES, SITE_TYPES, STATUS_COLOURS } from '../utils/constants.js'

// F3 — Analytics dashboard, for the open demo (sample data) and the staff area
// (real reports). Every figure is a plain count of citizen observations or a
// waiting time; nothing here is a forecast or a dengue-risk score. Charts have animation turned off on purpose.

// With fewer finished reports than this, say that the figures prove little.
const ENOUGH_REPORTS = 10

const VERIFIED_EVER = ['verified', 'action_assigned', 'resolved']

// Our own legend: Recharts' default adds an English "legend icon" label for
// screen readers, which would leave English text in the Bangla interface.
function ChartLegend({ payload = [] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-2 text-xs text-slate-600 dark:text-slate-400">
      {payload.map((entry) => (
        <li key={entry.value} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: entry.color }} aria-hidden="true" />
          {entry.value}
        </li>
      ))}
    </ul>
  )
}

function ChartCard({ title, description, children, className = '', height = 'h-72' }) {
  return (
    <section className={`card p-5 ${className}`}>
      <h2 className="font-semibold">{title}</h2>
      <p className="muted text-sm">{description}</p>
      <div className={`mt-4 ${height}`}>{children}</div>
    </section>
  )
}

function ResponseTimes({ reports }) {
  const { t, formatNumber } = useTranslation()
  const times = responseTimes(reports)
  const show = ({ time }) => {
    if (time === null) return '—'
    const { unit, value } = readableDuration(time)
    return t(`dashboard.times.${unit}`, { n: formatNumber(value) })
  }
  const finished = ({ count }) => t('dashboard.times.basedOn', { count: formatNumber(count) })
  return (
    <section aria-labelledby="response-times">
      <h2 id="response-times" className="font-semibold">{t('dashboard.times.title')}</h2>
      <p className="muted text-sm">{t('dashboard.times.intro')}</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        <StatCard Icon={Clock} label={t('dashboard.times.decision')} value={show(times.decision)} hint={finished(times.decision)} tone="blue" />
        <StatCard Icon={Timer} label={t('dashboard.times.cleanUp')} value={show(times.cleanUp)} hint={finished(times.cleanUp)} tone="green" />
        <StatCard Icon={Hourglass} label={t('dashboard.times.waiting')} value={show(times.waiting)} hint={t('dashboard.times.open', { count: formatNumber(times.waiting.count) })} tone="amber" />
      </div>
      {Math.min(times.decision.count, times.cleanUp.count) < ENOUGH_REPORTS && (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t('dashboard.times.fewReports')}</p>
      )}
    </section>
  )
}

// People check every photo the AI accepts, which shows how far it can be trusted.
function AiAgreement({ reports }) {
  const { t, formatNumber } = useTranslation()
  const { confirmed, decided } = aiAgreement(reports)
  return (
    <section className="card flex flex-wrap items-center gap-x-10 gap-y-3 p-5" aria-labelledby="ai-agreement">
      <div className="min-w-60 max-w-2xl flex-1">
        <h2 id="ai-agreement" className="flex items-center gap-2 font-semibold">
          <ScanSearch className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          {t('dashboard.ai.title')}
        </h2>
        <p className="muted mt-1 text-sm">{t('dashboard.ai.text')}</p>
        {decided < ENOUGH_REPORTS && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('dashboard.times.fewReports')}</p>}
      </div>
      <p className="text-2xl font-bold">
        {decided === 0 ? '—' : t('clock.target.ratio', { met: formatNumber(confirmed), total: formatNumber(decided) })}
      </p>
    </section>
  )
}

// The 7-day target: how many confirmed sites were cleaned in time.
function CleanUpTarget({ reports }) {
  const { t, formatNumber } = useTranslation()
  const { met, total, overdue, waiting } = targetResults(reports)
  const figures = [
    ['met', total === 0 ? '—' : t('clock.target.ratio', { met: formatNumber(met), total: formatNumber(total) })],
    ['overdue', formatNumber(overdue)],
    ['waiting', formatNumber(waiting)],
  ]
  return (
    <section className="card flex flex-wrap items-center gap-x-10 gap-y-4 p-5" aria-labelledby="clean-up-target">
      <div className="min-w-60 max-w-2xl flex-1">
        <h2 id="clean-up-target" className="flex items-center gap-2 font-semibold">
          <AlarmClock className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          {t('clock.target.title')}
        </h2>
        <p className="muted mt-1 text-sm">{t('clock.why')}</p>
      </div>
      <dl className="flex flex-wrap gap-x-8 gap-y-3">
        {figures.map(([key, value]) => (
          <div key={key}>
            <dt className="muted text-sm">{t(`clock.target.${key}`)}</dt>
            <dd className={`text-2xl font-bold ${key === 'overdue' && overdue > 0 ? 'text-rose-700 dark:text-rose-400' : ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function Dashboard() {
  const { t, formatNumber, formatDate, pick } = useTranslation()
  const { isSample, actionsPath, reports, areas, areaById } = useReports()
  const [areaFilter, setAreaFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')

  const data = useMemo(
    () => reports.filter((r) => (areaFilter === 'all' || r.area === areaFilter) && (typeFilter === 'all' || r.siteType === typeFilter)),
    [reports, areaFilter, typeFilter],
  )
  const count = (statuses) => data.filter((r) => statuses.includes(r.status)).length
  const areaName = (r) => (r.area && areaById[r.area] ? pick(areaById[r.area].name) : t('common.unknownArea'))

  // Reports per day, with empty days shown as zero.
  const trend = useMemo(() => {
    const byDay = {}
    const resolvedByDay = {}
    data.forEach((r) => {
      const day = dhakaDay(r.createdAt)
      byDay[day] = (byDay[day] ?? 0) + 1
    })
    data.forEach((r) =>
      r.actions.forEach((a) => {
        if (a.completedAt && a.residentAnswer !== 'not_clean') {
          const day = dhakaDay(a.completedAt)
          resolvedByDay[day] = (resolvedByDay[day] ?? 0) + 1
        }
      }),
    )
    const days = [...Object.keys(byDay), ...Object.keys(resolvedByDay)].sort()
    if (days.length === 0) return []
    const out = []
    for (let d = new Date(days[0]); d <= new Date(days[days.length - 1]); d.setUTCDate(d.getUTCDate() + 1)) {
      const day = d.toISOString().slice(0, 10)
      out.push({ day, submitted: byDay[day] ?? 0, resolved: resolvedByDay[day] ?? 0 })
    }
    return out
  }, [data])

  // Reports outside the listed areas get a row of their own, so none go missing.
  const geoRows = areas.filter((a) => areaFilter === 'all' || a.id === areaFilter).map((a) => ({ id: a.id, name: pick(a.name) }))
  if (data.some((r) => !r.area)) geoRows.push({ id: null, name: t('common.unknownArea') })
  const geo = geoRows
    .map(({ id, name }) => {
      const inArea = data.filter((r) => (r.area ?? null) === id)
      const c = (s) => inArea.filter((r) => s.includes(r.status)).length
      return { name, awaiting: c(REVIEW_STATUSES), open: c(['verified', 'action_assigned']), resolved: c(['resolved']) }
    })

  const statusData = REPORT_STATUSES.map((s) => ({ key: s, name: t(`status.${s}`), value: count([s]) }))
  const priorityCounts = Object.fromEntries(PRIORITIES.map((p) => [p, data.filter((r) => priorityOf(r) === p).length]))
  const recent = [...data].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)

  const num = (v) => formatNumber(v)
  const tooltip = (value, name) => [formatNumber(value), name]
  const filtersActive = areaFilter !== 'all' || typeFilter !== 'all'

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <PageTitle title={t('dashboard.title')} intro={t('dashboard.intro')}>
        {isSample ? <SampleBadge /> : <RealBadge />}
      </PageTitle>

      {/* Filters */}
      <div className="card flex flex-wrap items-end gap-3 p-4">
        <label className="flex flex-col gap-1">
          <span className="label">{t('map.areaFilter')}</span>
          <select value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)} className="field w-auto min-w-44">
            <option value="all">{t('map.allAreas')}</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>{pick(a.name)}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">{t('map.siteTypeFilter')}</span>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="field w-auto min-w-44">
            <option value="all">{t('map.allSiteTypes')}</option>
            {SITE_TYPES.map((type) => (
              <option key={type} value={type}>{t(`siteType.${type}`)}</option>
            ))}
          </select>
        </label>
        {filtersActive && (
          <button type="button" onClick={() => { setAreaFilter('all'); setTypeFilter('all') }} className="btn-ghost">
            {t('map.resetFilters')}
          </button>
        )}
        <p className="w-full text-sm text-slate-500 sm:ml-auto sm:w-auto dark:text-slate-400">
          {t('dashboard.filteredCount', { shown: formatNumber(data.length), total: formatNumber(reports.length) })}
        </p>
      </div>

      {data.length === 0 ? (
        <div className="card">
          <EmptyState title={t(reports.length === 0 ? 'staff.noReports' : 'dashboard.table.empty')} text={t(reports.length === 0 ? 'staff.noReportsText' : 'actionCenter.emptyText')} />
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard Icon={ClipboardList} label={t('dashboard.cards.total')} value={formatNumber(data.length)} tone="teal" />
            <StatCard Icon={Inbox} label={t('dashboard.cards.awaiting')} value={formatNumber(count(REVIEW_STATUSES))} tone="blue" />
            <StatCard Icon={ShieldCheck} label={t('dashboard.cards.verifiedObs')} value={formatNumber(count(VERIFIED_EVER))} hint={t('dashboard.cards.verifiedObsHint')} tone="amber" />
            <StatCard Icon={CheckCircle2} label={t('dashboard.cards.resolved')} value={formatNumber(count(['resolved']))} tone="green" />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('dashboard.observationsNote')}</p>

          <CleanUpTarget reports={data} />

          {/* Sample reports have no full history, so there is nothing to measure */}
          {!isSample && <ResponseTimes reports={data} />}
          {!isSample && <AiAgreement reports={data} />}

          {/* Trend + priority */}
          <div className="grid gap-5 xl:grid-cols-3">
            <ChartCard className="xl:col-span-2" title={t('dashboard.charts.overTime')} description={t('dashboard.charts.overTimeText')}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ left: -20, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="fillSubmitted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#14b8a6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="day" tickFormatter={(d) => formatDate(d, { day: 'numeric', month: 'short' })} tick={{ fontSize: 12 }} minTickGap={16} />
                  <YAxis allowDecimals={false} tickFormatter={num} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={tooltip} labelFormatter={(d) => formatDate(d)} />
                  <Legend content={<ChartLegend />} />
                  <Area type="linear" dataKey="submitted" name={t('dashboard.charts.submittedSeries')} stroke="#0d9488" strokeWidth={2} fill="url(#fillSubmitted)" isAnimationActive={false} />
                  <Area type="linear" dataKey="resolved" name={t('dashboard.charts.resolvedSeries')} stroke="#15803d" strokeWidth={2} fill="none" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <section className="card flex flex-col p-5" data-tour="priority">
              <h2 className="font-semibold">{t('dashboard.priority.title')}</h2>
              <p className="muted text-sm">{t('dashboard.priority.intro')}</p>
              <div className="mt-4 grid gap-3">
                {PRIORITIES.map((p) => (
                  <Link
                    key={p}
                    to={`${actionsPath}?priority=${p}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 transition-colors hover:bg-slate-50 dark:border-navy-700 dark:hover:bg-navy-800"
                  >
                    <span className="flex items-center gap-3">
                      <PriorityBadge priority={p} />
                      <span className="text-sm text-slate-600 dark:text-slate-400">{t(`priority.rule.${p}`)}</span>
                    </span>
                    <span className="shrink-0 pl-3 text-xl font-bold">{formatNumber(priorityCounts[p])}</span>
                  </Link>
                ))}
              </div>
              <p className="mt-auto pt-4 text-xs text-slate-500 dark:text-slate-400">{t('priority.explainer')}</p>
            </section>
          </div>

          {/* Geography + status */}
          <div className="grid gap-5 xl:grid-cols-2">
            <ChartCard title={t('dashboard.charts.byArea')} description={t('dashboard.charts.byAreaText')} height="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={geo} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tickFormatter={num} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={tooltip} />
                  <Legend content={<ChartLegend />} />
                  <Bar dataKey="awaiting" stackId="a" name={t('dashboard.cards.awaiting')} fill={STATUS_COLOURS.under_review} isAnimationActive={false} />
                  <Bar dataKey="open" stackId="a" name={t('dashboard.cards.open')} fill={STATUS_COLOURS.verified} isAnimationActive={false} />
                  <Bar dataKey="resolved" stackId="a" name={t('dashboard.cards.resolved')} fill={STATUS_COLOURS.resolved} radius={[0, 4, 4, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title={t('dashboard.charts.byStatus')} description={t('dashboard.charts.byStatusText')} height="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tickFormatter={num} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={124} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => [formatNumber(v), t('dashboard.charts.reports')]} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                    {statusData.map((entry) => (
                      <Cell key={entry.key} fill={STATUS_COLOURS[entry.key]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('dashboard.areas.note')}</p>

          {/* Recent reports */}
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-navy-700">
              <div>
                <h2 className="font-semibold">{t('dashboard.recent.title')}</h2>
                <p className="muted text-sm">{t('dashboard.recent.intro')}</p>
              </div>
              <Link to={actionsPath} className="btn-secondary shrink-0">
                {t('dashboard.recent.all')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-navy-800">
              {recent.map((r) => (
                <li key={r.id}>
                  <Link to={`${actionsPath}?report=${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 hover:bg-slate-50 dark:hover:bg-navy-800/60">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300">
                      <SiteTypeIcon type={r.siteType} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{t(`siteType.${r.siteType}`)} · {areaName(r)}</span>
                      <span className="block font-mono text-xs text-slate-500 dark:text-slate-400">{r.id} · {formatDate(r.createdAt)}</span>
                    </span>
                    <PriorityBadge priority={priorityOf(r)} />
                    <StatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {isSample && (
            <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Hourglass className="h-3.5 w-3.5" aria-hidden="true" />
              {t('dashboard.demoNotice')}
            </p>
          )}
        </>
      )}
    </div>
  )
}
