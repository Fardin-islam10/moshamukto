import { Link } from 'react-router-dom'
import { Camera, ClipboardCheck, Map, ShieldCheck, Wrench } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'

const STEPS = [
  { key: 'report', Icon: Camera },
  { key: 'verify', Icon: ClipboardCheck },
  { key: 'act', Icon: Wrench },
  { key: 'see', Icon: Map },
]

export default function Home() {
  const { t, formatNumber } = useTranslation()
  const { reports } = useReports()
  const resolved = reports.filter((r) => r.status === 'resolved').length

  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-gradient-to-br from-teal-800 to-teal-950 px-6 py-10 text-white sm:px-10 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-200">{t('home.eyebrow')}</p>
        <h1 className="mt-2 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">{t('app.tagline')}</h1>
        <p className="mt-4 max-w-2xl text-teal-50">{t('home.intro')}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/report"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-teal-900 hover:bg-teal-50"
          >
            <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
            {t('home.ctaReport')}
          </Link>
          <Link
            to="/map"
            className="inline-flex items-center gap-2 rounded-lg border border-teal-200 px-5 py-3 font-semibold text-white hover:bg-teal-900"
          >
            <Map className="h-5 w-5 shrink-0" aria-hidden="true" />
            {t('home.ctaMap')}
          </Link>
        </div>
      </section>

      <section aria-labelledby="how-title">
        <h2 id="how-title" className="text-xl font-bold sm:text-2xl">
          {t('home.howTitle')}
        </h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ key, Icon }, index) => (
            <li key={key} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 text-teal-800">
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold">{formatNumber(index + 1)}</span>
              </div>
              <h3 className="mt-2 font-semibold">{t(`home.steps.${key}.title`)}</h3>
              <p className="mt-1 text-sm text-slate-600">{t(`home.steps.${key}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
            {t('home.principleTitle')}
          </h2>
          <p className="mt-2 text-sm text-slate-600">{t('home.principleText')}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">{t('home.sampleTitle')}</h2>
          <p className="mt-2 text-sm text-slate-600">
            {t('home.sampleText', { total: formatNumber(reports.length), resolved: formatNumber(resolved) })}
          </p>
        </div>
      </section>
    </div>
  )
}
