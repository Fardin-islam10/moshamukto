import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Globe,
  HeartPulse,
  Layers,
  ListChecks,
  Lock,
  Map,
  MapPin,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react'
import HeroVisual from '../components/HeroVisual.jsx'
import { TourButton } from '../components/GuidedTour.jsx'
import { SampleBadge, SectionHeading } from '../components/ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useReports } from '../context/ReportsContext.jsx'

const STEPS = [
  { key: 'report', Icon: Camera },
  { key: 'analyze', Icon: ScanSearch, planned: true },
  { key: 'verify', Icon: ClipboardCheck },
  { key: 'act', Icon: Wrench },
]

const FEATURES = [
  { key: 'reporting', Icon: Camera, status: 'prototype' },
  { key: 'map', Icon: Map, status: 'prototype' },
  { key: 'verification', Icon: ShieldCheck, status: 'prototype' },
  { key: 'actions', Icon: ListChecks, status: 'prototype' },
  { key: 'bilingual', Icon: Globe, status: 'prototype' },
  { key: 'privacy', Icon: Lock, status: 'prototype' },
  { key: 'ai', Icon: Sparkles, status: 'planned' },
  { key: 'indicator', Icon: Layers, status: 'research' },
]

const STATUS_CHIP = {
  prototype: 'bg-teal-500/10 text-teal-800 dark:text-teal-300',
  planned: 'bg-blue-500/10 text-blue-800 dark:text-blue-300',
  research: 'bg-violet-500/10 text-violet-800 dark:text-violet-300',
}

export default function Home() {
  const { t, formatNumber } = useTranslation()
  const { reports, areas } = useReports()

  // Demonstration figures computed from the synthetic sample data.
  const verifiedEver = reports.filter((r) => ['verified', 'action_assigned', 'resolved'].includes(r.status)).length
  const resolved = reports.filter((r) => r.status === 'resolved').length
  const stats = [
    { key: 'reports', value: reports.length },
    { key: 'verified', value: verifiedEver },
    { key: 'resolved', value: resolved },
    { key: 'areas', value: areas.length },
  ]

  return (
    <div>
      {/* B. Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:border-navy-800 dark:bg-navy-950">
        <div
          className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:22px_22px] dark:opacity-20"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_1fr]">
          <div data-tour="hero">
            <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-500" aria-hidden="true" />
              {t('home.badge')}
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-[56px] lg:leading-[1.05]">
              {t('home.headline')}
            </h1>
            <p className="muted mt-5 max-w-xl text-lg">{t('home.subhead')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/report" className="btn-primary h-12 px-5 text-base">
                <Camera className="h-5 w-5" aria-hidden="true" />
                {t('home.ctaReport')}
              </Link>
              <Link to="/map" className="btn-secondary h-12 px-5 text-base">
                <Map className="h-5 w-5" aria-hidden="true" />
                {t('home.ctaMap')}
              </Link>
            </div>
            <div className="mt-3">
              <TourButton className="btn-ghost h-11 px-3 text-teal-700 dark:text-teal-400" />
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
              {['humans', 'bilingual', 'privacy'].map((k) => (
                <li key={k} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                  {t(`home.trust.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* C. Impact (demonstration figures) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="impact-title">
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-navy-700">
            <h2 id="impact-title" className="font-semibold">{t('home.impact.title')}</h2>
            <SampleBadge />
          </div>
          <dl className="grid grid-cols-2 divide-slate-200 lg:grid-cols-4 lg:divide-x dark:divide-navy-700">
            {stats.map((s) => (
              <div key={s.key} className="px-6 py-6">
                <dt className="text-sm text-slate-600 dark:text-slate-400">{t(`home.impact.${s.key}`)}</dt>
                <dd className="mt-1 text-3xl font-bold tracking-tight">{formatNumber(s.value)}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-slate-200 px-6 py-3 text-xs text-slate-500 dark:border-navy-700 dark:text-slate-400">{t('home.impact.note')}</p>
        </div>
      </section>

      {/* D. How it works */}
      <section id="how-it-works" className="scroll-mt-24 bg-white py-16 sm:py-20 dark:bg-navy-900/40" aria-labelledby="how-title">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow={t('home.how.eyebrow')} title={<span id="how-title">{t('home.how.title')}</span>} intro={t('home.how.intro')} />
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ key, Icon, planned }, index) => (
              <li key={key} className="card relative p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-950 text-teal-400 dark:bg-teal-500/15">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-400">{formatNumber(index + 1).padStart(2, formatNumber(0))}</span>
                </div>
                <h3 className="mt-5 flex flex-wrap items-center gap-2 text-lg font-semibold">
                  {t(`home.how.steps.${key}.title`)}
                  {planned && <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CHIP.planned}`}>{t('common.planned')}</span>}
                </h3>
                <p className="muted mt-2 text-sm">{t(`home.how.steps.${key}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* E. Feature showcase */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="features-title">
        <SectionHeading eyebrow={t('home.features.eyebrow')} title={<span id="features-title">{t('home.features.title')}</span>} intro={t('home.features.intro')} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ key, Icon, status }) => (
            <div key={key} className="card flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <Icon className="h-6 w-6 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CHIP[status]}`}>{t(`common.${status}`)}</span>
              </div>
              <h3 className="mt-4 font-semibold">{t(`home.features.items.${key}.title`)}</h3>
              <p className="muted mt-1.5 text-sm">{t(`home.features.items.${key}.text`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* F. SDG 3 alignment */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20" aria-labelledby="sdg-title">
        <div className="overflow-hidden rounded-3xl bg-navy-950 text-white dark:border dark:border-navy-700">
          <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-300">
                <HeartPulse className="h-4 w-4" aria-hidden="true" />
                {t('home.sdg.badge')}
              </span>
              <h2 id="sdg-title" className="mt-4 text-2xl font-bold leading-tight sm:text-3xl">{t('home.sdg.title')}</h2>
              <p className="mt-4 text-slate-300">{t('home.sdg.intro')}</p>
            </div>
            <div className="grid gap-4">
              {['t33', 't3d', 'local'].map((k) => (
                <div key={k} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <p className="flex items-center gap-2 font-semibold">
                    <Target className="h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
                    {t(`home.sdg.items.${k}.title`)}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-300">{t(`home.sdg.items.${k}.text`)}</p>
                </div>
              ))}
              <p className="text-xs text-slate-400">{t('home.sdg.note')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-950">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t('home.cta.title')}</h2>
            <p className="muted mt-2 max-w-xl">{t('home.cta.text')}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/report" className="btn-primary h-12 px-5">
              <MapPin className="h-5 w-5" aria-hidden="true" />
              {t('home.ctaReport')}
            </Link>
            <Link to="/admin" className="btn-secondary h-12 px-5">
              {t('home.cta.admin')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
