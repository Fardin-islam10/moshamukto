import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, CheckCircle2, Copy, KeyRound } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'

// Shown after a report is saved. The tracking code appears only here: the
// server keeps just a hash of it, so a lost code cannot be recovered.
export default function ReportSent({ report, area, onAnother }) {
  const { t, pick } = useTranslation()
  const [copied, setCopied] = useState(false)
  const heading = useRef(null)
  const code = useRef(null)

  // Tells screen-reader and keyboard users that the page has changed.
  useEffect(() => heading.current?.focus(), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report.trackingCode)
      setCopied(true)
    } catch {
      // Copying is blocked in some browsers: select the code so it can be copied by hand.
      window.getSelection()?.selectAllChildren(code.current)
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
      <div className="card p-6 text-center sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-700 dark:text-teal-400">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 ref={heading} tabIndex={-1} className="mt-5 text-2xl font-bold tracking-tight outline-none">
          {t('report.success.title')}
        </h1>
        <p className="muted mt-2">{t('report.success.text')}</p>

        <div className="mt-6 rounded-xl border border-amber-300/60 bg-amber-50 p-5 text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
          <p className="flex items-center justify-center gap-2 text-sm font-semibold">
            <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t('report.success.code')}
          </p>
          <p ref={code} className="mt-2 font-mono text-xl font-bold tracking-wide whitespace-nowrap sm:text-3xl">
            {report.trackingCode}
          </p>
          <button type="button" onClick={copy} className="btn-dark mt-4">
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            <span aria-live="polite">{t(copied ? 'report.success.copied' : 'report.success.copy')}</span>
          </button>
          <p className="mt-3 text-sm">{t('report.success.codeNote')}</p>
          {report.remembered && <p className="mt-1 text-sm">{t('report.success.remembered')}</p>}
        </div>

        <dl className="mt-6 grid gap-4 rounded-xl bg-canvas p-4 text-left text-sm sm:grid-cols-3 dark:bg-navy-950">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">{t('report.success.id')}</dt>
            <dd className="font-mono font-semibold">{report.reference}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">{t('report.siteType.label')}</dt>
            <dd className="font-semibold">{t(`siteType.${report.siteType}`)}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">{t('report.success.area')}</dt>
            <dd className="font-semibold">{area ? pick(area.name) : t('common.unknownArea')}</dd>
          </div>
        </dl>
        <p className="mt-6 font-semibold">{t('selfClean.ask')}</p>
        <p className="muted mt-1 text-sm">{t('selfClean.askText')}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          {/* The code travels in memory, never in the web address. */}
          <Link to="/track" state={{ trackingCode: report.trackingCode }} className="btn-primary">
            {t('report.success.track')}
          </Link>
          <button type="button" onClick={onAnother} className="btn-ghost">
            {t('report.success.another')}
          </button>
        </div>
      </div>
    </div>
  )
}
