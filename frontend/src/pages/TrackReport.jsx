import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { AlertCircle, LoaderCircle, RefreshCw, Search, SearchX, Smartphone, Trash2 } from 'lucide-react'
import CleanUpResult from '../components/CleanUpResult.jsx'
import SelfCleanUp from '../components/SelfCleanUp.jsx'
import ReportTimeline from '../components/ReportTimeline.jsx'
import { EmptyState } from '../components/ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'
import { trackReport, wakeServer } from '../services/api.js'
import { forgetReport, loadSavedReports } from '../utils/savedReports.js'

// Citizen status tracking (F14): the feedback loop that keeps people reporting.
// Real reports need the private code given at submission. `?id=DW-1021` shows a
// report from the sample data instead, for the guided demo.

const CODE_LENGTH = 12
// An open page shows staff decisions without the resident doing anything.
const REFRESH_MS = 15_000
const FINISHED = ['resolved', 'rejected']
const EXAMPLE_ID = 'DW-1021'
const clean = (code) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')

const ERRORS = {
  report_not_found: 'track.error.notFound',
  too_many_requests: 'track.error.tooMany',
  unreachable: 'track.error.unreachable',
}

// Sample reports have no full history, so use the dates they do have.
function sampleAsTracked(sample) {
  const finished = sample.actions.at(-1)?.completedAt
  return {
    ...sample,
    reference: sample.id,
    history: [
      { status: 'submitted', changedAt: sample.createdAt },
      ...(finished ? [{ status: 'resolved', changedAt: finished }] : []),
    ],
  }
}

export default function TrackReport() {
  const { t, formatDate, formatTime, pick } = useTranslation()
  const { reports, areaById, loading } = useReports()
  const [searchParams, setSearchParams] = useSearchParams()
  const { state } = useLocation()
  const [input, setInput] = useState(state?.trackingCode ?? '')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null) // { code, report, checkedAt }
  const [saved, setSaved] = useState(loadSavedReports)
  const latest = useRef(0)

  const sampleId = searchParams.get('id')
  const sample = sampleId && reports.find((r) => r.id === sampleId)
  const areaName = (id) => areaById[id] && pick(areaById[id].name)

  const check = async (code) => {
    // Ignore an answer that arrives after a newer question.
    const turn = ++latest.current
    if (sampleId) setSearchParams({}, { replace: true })
    setResult(null)
    setError(null)
    if (clean(code).length !== CODE_LENGTH) return setError('track.error.format')
    setChecking(true)
    try {
      const report = await trackReport(code)
      if (turn === latest.current) setResult({ code, report, checkedAt: new Date().toISOString() })
    } catch (problem) {
      if (turn === latest.current) setError(ERRORS[problem.code] ?? 'track.error.unexpected')
    } finally {
      if (turn === latest.current) setChecking(false)
    }
  }

  const shownCode = result?.code
  const finished = FINISHED.includes(result?.report.status)

  // Quietly asks again while the page is open, and as soon as someone returns to it.
  useEffect(() => {
    if (!shownCode || finished) return
    const turn = latest.current
    const refresh = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const report = await trackReport(shownCode)
        if (turn === latest.current) setResult({ code: shownCode, report, checkedAt: new Date().toISOString() })
      } catch {
        /* keep the last answer; the time shown tells how old it is */
      }
    }
    const timer = setInterval(refresh, REFRESH_MS)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [shownCode, finished])

  // Arriving from "Track this report" checks that code straight away.
  useEffect(() => {
    if (state?.trackingCode) check(state.trackingCode)
    else if (!sampleId) wakeServer()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the page opens
  }, [])

  const submit = (event) => {
    event.preventDefault()
    check(input)
  }

  const open = (code) => {
    setInput(code)
    check(code)
  }

  const forget = (report) => {
    if (window.confirm(t('track.saved.confirm', { id: report.reference }))) setSaved(forgetReport(report.trackingCode))
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('track.title')}</h1>
      <p className="muted mt-2">{t('track.intro')}</p>

      <form onSubmit={submit} className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1">
          <span className="label">{t('track.inputLabel')}</span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="7KQ4-9XHM-2TRB"
            className="field font-mono uppercase placeholder:opacity-60"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={40}
          />
        </label>
        <button type="submit" disabled={checking} className="btn-primary h-11">
          {checking ? <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
          {t('track.submit')}
        </button>
      </form>

      <div className="mt-6" aria-live="polite">
        {checking ? (
          <p className="muted text-sm">{t('track.checking')}</p>
        ) : error ? (
          <p className="flex items-start gap-2 rounded-xl border border-coral-600/30 bg-coral-600/10 p-4 text-sm font-medium text-coral-600 dark:text-coral-400">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t(error)}
          </p>
        ) : result ? (
          <>
            <ReportTimeline report={result.report} areaName={areaName(result.report.area)} />
            {result.report.shared && <p className="mt-3 rounded-xl bg-sky-500/10 p-3 text-sm text-sky-900 dark:text-sky-200">{t('track.shared')}</p>}
            <SelfCleanUp
              key={`self ${result.code}`}
              report={result.report}
              code={result.code}
              onSent={(report) => setResult({ code: result.code, report, checkedAt: new Date().toISOString() })}
            />
            {result.report.cleanUp && (
              <CleanUpResult
                key={result.code + result.report.cleanUp.completedAt}
                report={result.report}
                code={result.code}
                onAnswered={(report) => setResult({ code: result.code, report, checkedAt: new Date().toISOString() })}
              />
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="muted">
                {t(finished ? 'track.checkedAt' : 'track.autoUpdate', { time: formatTime(result.checkedAt) })}
              </p>
              <button type="button" onClick={() => check(result.code)} className="btn-secondary min-h-9 px-3 py-1.5">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {t('track.refresh')}
              </button>
            </div>
          </>
        ) : sample ? (
          <ReportTimeline report={sampleAsTracked(sample)} areaName={areaName(sample.area)} isSample />
        ) : sampleId && !loading ? (
          <div className="card">
            <EmptyState Icon={SearchX} title={t('track.sampleMissing.title', { id: sampleId })} text={t('track.sampleMissing.text')} />
          </div>
        ) : null}
      </div>

      {saved.length > 0 && (
        <section className="card mt-6 p-5" aria-labelledby="saved-reports">
          <h2 id="saved-reports" className="flex items-center gap-2 font-semibold">
            <Smartphone className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            {t('track.saved.title')}
          </h2>
          <p className="muted mt-1 text-sm">{t('track.saved.text')}</p>
          <ul className="mt-3 divide-y divide-slate-200 dark:divide-navy-700">
            {saved.map((report) => (
              <li key={report.trackingCode} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{t(`siteType.${report.siteType}`)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{report.reference}</span> · {formatDate(report.createdAt)}
                  </p>
                </div>
                <button type="button" onClick={() => open(report.trackingCode)} className="btn-secondary min-h-9 px-3 py-1.5">
                  {t('track.submit')}
                </button>
                <button
                  type="button"
                  onClick={() => forget(report)}
                  aria-label={t('track.saved.remove', { id: report.reference })}
                  title={t('track.saved.remove', { id: report.reference })}
                  className="btn-ghost min-h-9 px-2.5 py-1.5 text-coral-600 dark:text-coral-400"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Link to="/report" className="font-medium text-teal-700 hover:underline dark:text-teal-400">
          {t('track.reportNew')}
        </Link>
        {!sampleId && (
          <button
            type="button"
            onClick={() => {
              latest.current++
              setChecking(false)
              setError(null)
              setResult(null)
              setSearchParams({ id: EXAMPLE_ID })
            }}
            className="font-medium text-slate-600 hover:underline dark:text-slate-400"
          >
            {t('track.seeSample')}
          </button>
        )}
      </div>
    </div>
  )
}
