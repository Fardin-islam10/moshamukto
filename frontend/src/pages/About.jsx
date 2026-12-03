import { CheckCircle2, Clock, FlaskConical } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import { useTranslation } from '../hooks/useTranslation.js'

// What the prototype does and does not do. Mirrors the feature table in the
// README; statuses here describe this build, not the planned system.

const BUILT = ['f1', 'f2', 'f3', 'f4', 'f5', 'f12']
const PLANNED = ['f6', 'f7', 'f8', 'f9', 'f11', 'f14']
const RESEARCH = ['f10', 'f13', 'f15', 'f16']
const PRINCIPLES = ['human', 'observations', 'privacy', 'sample']

function FeatureList({ title, items, Icon, tone }) {
  const { t } = useTranslation()
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className={`flex items-center gap-2 font-semibold ${tone}`}>
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        {title}
      </h2>
      <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
        {items.map((id) => (
          <li key={id}>
            <span className="font-mono text-xs text-slate-500">{id.toUpperCase()}</span> {t(`about.features.${id}`)}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function About() {
  const { t } = useTranslation()
  return (
    <div className="space-y-6">
      <PageHeader title={t('about.title')} intro={t('about.intro')} />

      <div className="grid gap-4 lg:grid-cols-3">
        <FeatureList title={t('about.inPrototype')} items={BUILT} Icon={CheckCircle2} tone="text-green-800" />
        <FeatureList title={t('about.planned')} items={PLANNED} Icon={Clock} tone="text-blue-800" />
        <FeatureList title={t('about.research')} items={RESEARCH} Icon={FlaskConical} tone="text-violet-800" />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">{t('about.principlesTitle')}</h2>
        <ul className="mt-3 grid gap-3 text-sm text-slate-700 md:grid-cols-2">
          {PRINCIPLES.map((key) => (
            <li key={key}>
              <p className="font-medium text-slate-900">{t(`about.principles.${key}.title`)}</p>
              <p>{t(`about.principles.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
        <h2 className="font-semibold text-slate-900">{t('about.languageTitle')}</h2>
        <p className="mt-2">{t('about.languageText')}</p>
      </section>
    </div>
  )
}
