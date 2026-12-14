import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  Calculator,
  Check,
  ClipboardList,
  Clock,
  Eye,
  Globe,
  LayoutDashboard,
  ListChecks,
  Map,
  Minus,
  PhoneOff,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { SectionHeading } from '../components/ui.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { useTour } from '../components/GuidedTour.jsx'

// Business model as a product page (Round 1: "Business Model & Scalability").
// Plans are PROPOSED and have no prices: the team sets them with a pilot
// partner. The calculator only uses numbers the visitor types in; the
// optional example values are labelled as illustrative, not data.

const PROBLEMS = [
  { key: 'search', Icon: Search },
  { key: 'scattered', Icon: PhoneOff },
  { key: 'visibility', Icon: Eye },
]

const FEATURES = [
  { key: 'actionCenter', Icon: ListChecks, status: 'prototype' },
  { key: 'map', Icon: Map, status: 'prototype' },
  { key: 'dashboard', Icon: LayoutDashboard, status: 'prototype' },
  { key: 'citizenApp', Icon: Globe, status: 'prototype' },
  { key: 'tracking', Icon: ClipboardList, status: 'prototype' },
  { key: 'ai', Icon: Sparkles, status: 'planned' },
  { key: 'roles', Icon: ShieldCheck, status: 'prototype' },
  { key: 'briefs', Icon: Clock, status: 'planned' },
]

const STATUS_CHIP = {
  prototype: 'bg-teal-500/10 text-teal-800 dark:text-teal-300',
  planned: 'bg-blue-500/10 text-blue-800 dark:text-blue-300',
}

// yes / partial / no, based on public descriptions of each approach.
const COMPARISON = {
  columns: ['drives', 'science', 'dashboards', 'us'],
  rows: [
    { key: 'photoReports', values: ['no', 'yes', 'no', 'yes'] },
    { key: 'verification', values: ['yes', 'yes', 'no', 'yes'] },
    { key: 'assignTrack', values: ['partial', 'no', 'no', 'yes'] },
    { key: 'feedback', values: ['no', 'yes', 'no', 'yes'] },
    { key: 'bangla', values: ['yes', 'partial', 'partial', 'yes'] },
  ],
}

const PLANS = [
  { key: 'pilot', Icon: PlayCircle },
  { key: 'city', Icon: Building2, featured: true },
  { key: 'network', Icon: Users },
]

const FIELDS = [
  { key: 'n1', group: 'current' },
  { key: 'm1', group: 'current' },
  { key: 's1', group: 'current' },
  { key: 'n2', group: 'reports' },
  { key: 'm2', group: 'reports' },
  { key: 'p2', group: 'reports' },
  { key: 'c', group: 'common' },
]
const EXAMPLE = { n1: '1000', m1: '10', s1: '10', n2: '50', m2: '20', p2: '50', c: '200' }
const EMPTY = Object.fromEntries(FIELDS.map((f) => [f.key, '']))

function Mark({ value }) {
  const { t } = useTranslation()
  const Icon = value === 'yes' ? Check : value === 'partial' ? Minus : X
  const tone = value === 'yes' ? 'text-teal-600 dark:text-teal-400' : value === 'partial' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'
  return (
    <span className={`inline-flex items-center justify-center ${tone}`} title={t(`cities.compare.marks.${value}`)}>
      <Icon className="h-5 w-5" aria-hidden="true" />
      <span className="sr-only">{t(`cities.compare.marks.${value}`)}</span>
    </span>
  )
}

export default function ForCities() {
  const { t, formatNumber } = useTranslation()
  const { start } = useTour()
  const [values, setValues] = useState(EMPTY)
  const [example, setExample] = useState(false)

  const num = (k) => {
    const v = Number(values[k])
    return Number.isFinite(v) && values[k] !== '' && v >= 0 ? v : null
  }

  const result = useMemo(() => {
    const [n1, m1, s1, n2, m2, p2, c] = ['n1', 'm1', 's1', 'n2', 'm2', 'p2', 'c'].map(num)
    const current = n1 && m1 && s1 ? (n1 * m1) / 60 / s1 : null
    const reports = n2 && m2 && p2 ? (n2 * m2) / 60 / ((n2 * p2) / 100) : null
    return {
      currentHours: current,
      reportHours: reports,
      currentCost: current != null && c != null ? current * c : null,
      reportCost: reports != null && c != null ? reports * c : null,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values])

  const fmt = (v, digits = 1) => (v == null ? '—' : formatNumber(Math.round(v * 10 ** digits) / 10 ** digits))
  // The "illustrative" warning stays until Clear, because other example
  // values remain even after one field is edited.
  const setField = (k, v) => setValues((cur) => ({ ...cur, [k]: v }))

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-200/80 bg-white dark:border-navy-800 dark:bg-navy-950">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <p className="eyebrow">{t('cities.eyebrow')}</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{t('cities.title')}</h1>
          <p className="muted mt-5 max-w-2xl text-lg">{t('cities.intro')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={start} className="btn-primary h-12 px-5 text-base">
              <PlayCircle className="h-5 w-5" aria-hidden="true" />
              {t('tour.launch')}
            </button>
            <Link to="/admin" className="btn-secondary h-12 px-5 text-base">
              {t('home.cta.admin')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Problems for the city */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow={t('cities.problems.eyebrow')} title={t('cities.problems.title')} />
        <div className="grid gap-4 md:grid-cols-3">
          {PROBLEMS.map(({ key, Icon }) => (
            <div key={key} className="card p-6">
              <Icon className="h-6 w-6 text-coral-600 dark:text-coral-400" aria-hidden="true" />
              <h3 className="mt-4 font-semibold">{t(`cities.problems.items.${key}.title`)}</h3>
              <p className="muted mt-1.5 text-sm">{t(`cities.problems.items.${key}.text`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* What the city gets */}
      <section className="bg-white py-16 dark:bg-navy-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow={t('cities.features.eyebrow')} title={t('cities.features.title')} intro={t('cities.features.intro')} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ key, Icon, status }) => (
              <div key={key} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <Icon className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CHIP[status]}`}>{t(`common.${status}`)}</span>
                </div>
                <h3 className="mt-3 font-semibold">{t(`cities.features.items.${key}.title`)}</h3>
                <p className="muted mt-1 text-sm">{t(`cities.features.items.${key}.text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="compare-title">
        <SectionHeading eyebrow={t('cities.compare.eyebrow')} title={<span id="compare-title">{t('cities.compare.title')}</span>} intro={t('cities.compare.intro')} />
        <div className="card relative overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-canvas text-xs text-slate-500 dark:border-navy-700 dark:bg-navy-950 dark:text-slate-400">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">{t('cities.compare.capability')}</th>
                {COMPARISON.columns.map((col) => (
                  <th key={col} scope="col" className={`px-4 py-3 text-center font-medium ${col === 'us' ? 'text-teal-700 dark:text-teal-400' : ''}`}>
                    {t(`cities.compare.columns.${col}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
              {COMPARISON.rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row" className="px-4 py-3 font-medium">{t(`cities.compare.rows.${row.key}`)}</th>
                  {row.values.map((v, i) => (
                    <td key={i} className={`px-4 py-3 text-center ${COMPARISON.columns[i] === 'us' ? 'bg-teal-500/5' : ''}`}>
                      <Mark value={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-navy-700 dark:text-slate-400">{t('cities.compare.note')}</p>
        </div>
      </section>

      {/* Proposed plans */}
      <section className="bg-white py-16 dark:bg-navy-900/40" aria-labelledby="plans-title">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow={t('cities.plans.eyebrow')} title={<span id="plans-title">{t('cities.plans.title')}</span>} intro={t('cities.plans.intro')} />
          <div className="grid gap-4 lg:grid-cols-3" data-tour="plans">
            {PLANS.map(({ key, Icon, featured }) => (
              <div key={key} className={`card flex flex-col p-6 ${featured ? 'ring-2 ring-teal-500' : ''}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-950 text-teal-400 dark:bg-teal-500/15">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-400/15 dark:text-amber-300">{t('cities.plans.proposed')}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">{t(`cities.plans.items.${key}.title`)}</h3>
                <p className="muted mt-1 text-sm">{t(`cities.plans.items.${key}.who`)}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  {['a', 'b', 'c'].map((n) => (
                    <li key={n} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                      {t(`cities.plans.items.${key}.includes.${n}`)}
                    </li>
                  ))}
                </ul>
                <p className="mt-auto pt-5 text-sm font-semibold">{t(`cities.plans.items.${key}.pricing`)}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('cities.plans.note')}</p>
        </div>
      </section>

      {/* Calculator */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="calc-title">
        <SectionHeading eyebrow={t('cities.calc.eyebrow')} title={<span id="calc-title">{t('cities.calc.title')}</span>} intro={t('cities.calc.intro')}>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => {
                setValues(EXAMPLE)
                setExample(true)
              }}
              className="btn-secondary"
            >
              {t('cities.calc.example')}
            </button>
            <button
              type="button"
              onClick={() => {
                setValues(EMPTY)
                setExample(false)
              }}
              className="btn-ghost"
            >
              {t('cities.calc.clear')}
            </button>
          </div>
        </SectionHeading>

        {example && (
          <p role="status" className="mb-4 rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-sm font-medium text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
            {t('cities.calc.exampleWarning')}
          </p>
        )}

        <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
          <div className="card grid gap-6 p-6 md:grid-cols-2">
            {['current', 'reports'].map((group) => (
              <fieldset key={group}>
                <legend className="font-semibold">{t(`cities.calc.groups.${group}`)}</legend>
                <div className="mt-3 space-y-3">
                  {FIELDS.filter((f) => f.group === group).map((f) => (
                    <label key={f.key} className="flex flex-col gap-1">
                      <span className="label">{t(`cities.calc.fields.${f.key}`)}</span>
                      <input type="number" min="0" inputMode="decimal" value={values[f.key]} onChange={(e) => setField(f.key, e.target.value)} className="field" />
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="label">{t('cities.calc.fields.c')}</span>
              <input type="number" min="0" inputMode="decimal" value={values.c} onChange={(e) => setField('c', e.target.value)} className="field md:max-w-xs" />
            </label>
          </div>

          <div className="card flex flex-col p-6" aria-live="polite">
            <h3 className="flex items-center gap-2 font-semibold">
              <Calculator className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              {t('cities.calc.results')}
            </h3>
            <dl className="mt-4 space-y-4 text-sm">
              {[
                ['currentHours', 'currentCost', 'current'],
                ['reportHours', 'reportCost', 'reports'],
              ].map(([h, c, g]) => (
                <div key={g} className="rounded-xl bg-canvas p-4 dark:bg-navy-950">
                  <dt className="font-medium">{t(`cities.calc.groups.${g}`)}</dt>
                  <dd className="mt-2 grid grid-cols-2 gap-2">
                    <span>
                      <span className="block text-2xl font-bold">{fmt(result[h])}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{t('cities.calc.hoursPerSite')}</span>
                    </span>
                    <span>
                      <span className="block text-2xl font-bold">{fmt(result[c], 0)}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{t('cities.calc.costPerSite')}</span>
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
            <details className="mt-4 text-xs text-slate-600 dark:text-slate-400">
              <summary className="cursor-pointer font-medium">{t('cities.calc.formulaTitle')}</summary>
              <p className="mt-2">{t('cities.calc.formulaCurrent')}</p>
              <p className="mt-1">{t('cities.calc.formulaReports')}</p>
              <p className="mt-1">{t('cities.calc.formulaCost')}</p>
            </details>
            <p className="mt-auto pt-4 text-xs text-slate-500 dark:text-slate-400">{t('cities.calc.disclaimer')}</p>
          </div>
        </div>
      </section>
    </div>
  )
}
