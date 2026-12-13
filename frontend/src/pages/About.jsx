import { CheckCircle2, Clock, FlaskConical, Globe, HeartPulse, Lock, Users } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'

// What the prototype does and does not do. Mirrors the feature table in the
// README; statuses here describe this build, not the planned system.

const BUILT = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f12', 'f14']
const PLANNED = ['f7', 'f8', 'f9', 'f11']
const RESEARCH = ['f10', 'f13', 'f15', 'f16']
const PRINCIPLES = ['human', 'observations', 'privacy', 'sample']
const DATA_TOPICS = ['what', 'clean', 'who', 'where', 'code']

function FeatureList({ title, items, Icon, tone }) {
  const { t } = useTranslation()
  return (
    <section className="card p-6">
      <h2 className={`flex items-center gap-2 font-semibold ${tone}`}>
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        {title}
      </h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        {items.map((id) => (
          <li key={id} className="flex gap-3">
            <span className="w-8 shrink-0 font-mono text-xs leading-5 text-slate-400">{id.toUpperCase()}</span>
            <span>{t(`about.features.${id}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function About() {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 sm:py-14">
      <div className="max-w-3xl">
        <p className="eyebrow">{t('about.eyebrow')}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{t('about.title')}</h1>
        <p className="muted mt-3 text-lg">{t('about.intro')}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <FeatureList title={t('about.inPrototype')} items={BUILT} Icon={CheckCircle2} tone="text-teal-700 dark:text-teal-400" />
        <FeatureList title={t('about.planned')} items={PLANNED} Icon={Clock} tone="text-blue-700 dark:text-blue-400" />
        <FeatureList title={t('about.research')} items={RESEARCH} Icon={FlaskConical} tone="text-violet-700 dark:text-violet-400" />
      </div>

      <section className="card p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <HeartPulse className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          {t('about.principlesTitle')}
        </h2>
        <ul className="mt-5 grid gap-5 md:grid-cols-2">
          {PRINCIPLES.map((key) => (
            <li key={key}>
              <p className="font-semibold">{t(`about.principles.${key}.title`)}</p>
              <p className="muted mt-1 text-sm">{t(`about.principles.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* The report form links here */}
      <section id="privacy" className="card scroll-mt-24 p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Lock className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          {t('about.data.title')}
        </h2>
        <dl className="mt-5 grid gap-5 md:grid-cols-2">
          {DATA_TOPICS.map((key) => (
            <div key={key}>
              <dt className="font-semibold">{t(`about.data.${key}`)}</dt>
              <dd className="muted mt-1 text-sm">{t(`about.data.${key}Text`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-semibold">
            <Globe className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            {t('about.languageTitle')}
          </h2>
          <p className="muted mt-2 text-sm">{t('about.languageText')}</p>
        </section>
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-semibold">
            <Users className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            {t('about.teamTitle')}
          </h2>
          <p className="muted mt-2 text-sm">{t('about.teamText')}</p>
        </section>
      </div>
    </div>
  )
}
