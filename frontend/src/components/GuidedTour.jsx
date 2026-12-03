import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, PlayCircle, X } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'

// Guided demo tour: walks a visitor (e.g. a judge) through the whole closed
// loop in about a minute. It drives the REAL prototype: it creates one demo
// report in this browser and moves it through review, assignment and
// resolution using the same service functions as the UI. Nothing is faked
// and nothing leaves the browser; "Reset sample data" removes the report.

const TourContext = createContext(null)

// Each step: where to go, what to highlight (data-tour attribute) and how far
// the demo report must have progressed before the step is shown.
const STEPS = [
  { key: 'intro', route: () => '/', target: 'hero' },
  { key: 'report', route: () => '/report', target: 'report-form' },
  { key: 'map', route: (id) => `/map?report=${id}`, target: 'map', needs: 'exists' },
  { key: 'tracking', route: (id) => `/track?id=${id}`, target: 'track-timeline', needs: 'exists' },
  { key: 'review', route: (id) => `/admin/actions?report=${id}`, target: 'review', needs: 'exists' },
  { key: 'assign', route: (id) => `/admin/actions?report=${id}`, target: 'assign', needs: 'verified' },
  { key: 'resolve', route: (id) => `/admin/actions?report=${id}`, target: 'actions', needs: 'assigned' },
  { key: 'feedback', route: (id) => `/track?id=${id}`, target: 'track-timeline', needs: 'resolved' },
  { key: 'dashboard', route: () => '/admin', target: 'priority' },
  { key: 'business', route: () => '/for-cities', target: 'plans' },
]
const LEVEL = { exists: 0, verified: 1, assigned: 2, resolved: 3 }
const PROGRESS = ['submitted', 'under_review', 'verified', 'action_assigned', 'resolved']

// A synthetic demo report near the Mirpur sample area.
const DEMO_REPORT = { lat: 23.8091, lng: 90.3702, siteType: 'container', description: '', hasPhoto: true, area: 'mirpur' }

export function TourProvider({ children }) {
  const navigate = useNavigate()
  const { reports, createReport, updateReportStatus, assignAction, updateActionStatus } = useReports()
  const [step, setStep] = useState(-1) // -1 = not running
  const [busy, setBusy] = useState(false)
  const demoId = useRef(null)
  const reportsRef = useRef(reports)
  reportsRef.current = reports

  // Bring the demo report to at least the requested stage, using the same
  // functions the buttons in the Action Center use.
  const ensure = useCallback(
    async (needs) => {
      let report = demoId.current ? reportsRef.current.find((r) => r.id === demoId.current) : null
      if (!report || !PROGRESS.includes(report.status)) {
        report = await createReport(DEMO_REPORT)
        demoId.current = report.id
      }
      const level = LEVEL[needs]
      if (level >= LEVEL.verified && PROGRESS.indexOf(report.status) < 2) {
        if (report.status === 'submitted') report = await updateReportStatus(report.id, 'under_review')
        report = await updateReportStatus(report.id, 'verified')
      }
      if (level >= LEVEL.assigned && report.status === 'verified') {
        report = await assignAction(report.id, { actionType: 'clean_up', assignedTo: 'officer-1' })
      }
      if (level >= LEVEL.resolved && report.status === 'action_assigned') {
        const action = report.actions[report.actions.length - 1]
        report = await updateActionStatus(report.id, action.id, 'done')
      }
      return report.id
    },
    [createReport, updateReportStatus, assignAction, updateActionStatus],
  )

  const goTo = useCallback(
    async (index) => {
      const target = STEPS[index]
      if (!target) return
      setBusy(true)
      try {
        const id = target.needs ? await ensure(target.needs) : demoId.current
        navigate(target.route(id))
        setStep(index)
      } finally {
        setBusy(false)
      }
    },
    [ensure, navigate],
  )

  const start = useCallback(() => goTo(0), [goTo])
  const stop = useCallback(() => setStep(-1), [])

  // A link ending in ?tour=1 starts the tour (handy for judges and the video).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('tour') === '1') start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const value = useMemo(() => ({ active: step >= 0, step, busy, start, stop, goTo }), [step, busy, start, stop, goTo])

  return (
    <TourContext.Provider value={value}>
      {children}
      {step >= 0 && <TourCard />}
    </TourContext.Provider>
  )
}

function useSpotlight(target, step) {
  const location = useLocation()
  useEffect(() => {
    if (!target) return undefined
    let el = null
    let cancelled = false
    let tries = 0
    const find = () => {
      if (cancelled) return
      el = document.querySelector(`[data-tour="${target}"]`)
      if (el) {
        el.classList.add('tour-target')
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      } else if (tries++ < 60) {
        setTimeout(find, 100) // lazy pages may still be loading
      }
    }
    find()
    return () => {
      cancelled = true
      el?.classList.remove('tour-target')
    }
  }, [target, step, location.pathname, location.search])
}

function TourCard() {
  const { t, formatNumber } = useTranslation()
  const { step, busy, stop, goTo } = useContext(TourContext)
  const current = STEPS[step]
  const last = step === STEPS.length - 1
  const cardRef = useRef(null)
  useSpotlight(current.target, step)

  useEffect(() => {
    cardRef.current?.focus()
  }, [step])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') stop()
      if (e.key === 'ArrowRight' && !busy) (last ? stop() : goTo(step + 1))
      if (e.key === 'ArrowLeft' && !busy && step > 0) goTo(step - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, busy, last, stop, goTo])

  return (
    <div
      ref={cardRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="false"
      aria-labelledby="tour-title"
      className="fixed inset-x-3 bottom-3 z-[1300] rounded-2xl border border-navy-700 bg-navy-950 p-5 text-white shadow-2xl outline-none sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[400px]"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-teal-300">
          {t('tour.stepOf', { n: formatNumber(step + 1), total: formatNumber(STEPS.length) })}
        </p>
        <button type="button" onClick={stop} className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white" aria-label={t('tour.exit')}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <div className="h-full rounded-full bg-teal-400 transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>
      <h2 id="tour-title" className="mt-4 text-lg font-semibold">{t(`tour.steps.${current.key}.title`)}</h2>
      <p className="mt-1.5 text-sm text-slate-300" aria-live="polite">{t(`tour.steps.${current.key}.text`)}</p>
      {step === 0 && <p className="mt-3 rounded-lg bg-white/5 p-2.5 text-xs text-slate-400">{t('tour.demoNote')}</p>}
      <div className="mt-5 flex items-center justify-between gap-2">
        <button type="button" disabled={step === 0 || busy} onClick={() => goTo(step - 1)} className="btn min-h-9 px-3 text-slate-300 hover:bg-white/10 disabled:opacity-40">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('tour.back')}
        </button>
        {last ? (
          <button type="button" onClick={stop} className="btn-primary min-h-9 px-4">
            <Check className="h-4 w-4" aria-hidden="true" />
            {t('tour.finish')}
          </button>
        ) : (
          <button type="button" disabled={busy} onClick={() => goTo(step + 1)} className="btn-primary min-h-9 px-4">
            {step === 0 ? t('tour.begin') : t('tour.next')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}

export function useTour() {
  const context = useContext(TourContext)
  if (!context) throw new Error('useTour must be used inside <TourProvider>')
  return context
}

// The "See it in 60 seconds" button used on the landing page.
export function TourButton({ className = 'btn-dark h-12 px-5 text-base' }) {
  const { t } = useTranslation()
  const { start } = useTour()
  return (
    <button type="button" onClick={start} className={className}>
      <PlayCircle className="h-5 w-5" aria-hidden="true" />
      {t('tour.launch')}
    </button>
  )
}
