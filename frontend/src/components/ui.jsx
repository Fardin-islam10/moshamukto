import { Database, Droplets, Inbox } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { PRIORITY_STYLES } from '../utils/priority.js'

// Small shared building blocks. Visual styles for cards, buttons and fields
// live in index.css (.card, .btn-*, .field) so every page looks the same.

export function Logo({ compact = false, inverted = false }) {
  const { t } = useTranslation()
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${inverted ? 'bg-teal-500 text-navy-950' : 'bg-navy-950 text-teal-400 dark:bg-teal-500 dark:text-navy-950'}`}>
        <Droplets className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      {!compact && (
        <span className={`truncate text-[15px] font-bold tracking-tight ${inverted ? 'text-white' : 'text-navy-950 dark:text-white'}`}>
          {t('app.name')}
        </span>
      )}
    </span>
  )
}

// "Synthetic sample data" marker, used wherever demo data is displayed.
export function SampleBadge({ className = '' }) {
  const { t } = useTranslation()
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-400/15 dark:text-amber-300 ${className}`}
    >
      <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
      {t('common.sampleData')}
    </span>
  )
}

export function RealBadge({ className = '' }) {
  const { t } = useTranslation()
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-teal-500/15 px-2 py-0.5 text-xs font-medium text-teal-800 dark:text-teal-300 ${className}`}>
      <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
      {t('staff.realData')}
    </span>
  )
}

export function SectionHeading({ eyebrow, title, intro, align = 'left', children }) {
  const centred = align === 'center'
  return (
    <div className={`mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${centred ? 'text-center sm:justify-center' : ''}`}>
      <div className={`min-w-0 ${centred ? 'mx-auto max-w-2xl' : 'max-w-2xl'}`}>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
        {intro && <p className="muted mt-3">{intro}</p>}
      </div>
      {children}
    </div>
  )
}

export function PageTitle({ title, intro, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
        {intro && <p className="muted mt-1.5 max-w-3xl">{intro}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function StatCard({ Icon, label, value, hint, tone = 'teal' }) {
  const tones = {
    teal: 'bg-teal-500/10 text-teal-700 dark:text-teal-400',
    blue: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    green: 'bg-green-600/10 text-green-700 dark:text-green-400',
    coral: 'bg-coral-600/10 text-coral-600 dark:text-coral-400',
  }
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</p>
        {Icon && (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  )
}

export function PriorityBadge({ priority }) {
  const { t } = useTranslation()
  if (!priority) return <span className="text-sm text-slate-400">—</span>
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${PRIORITY_STYLES[priority]}`}>
      {t(`priority.${priority}`)}
    </span>
  )
}

export function EmptyState({ title, text, Icon = Inbox, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-navy-800 dark:text-slate-400">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="mt-4 font-semibold">{title}</p>
      {text && <p className="muted mt-1 max-w-sm text-sm">{text}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}

export function Loading() {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-teal-500 motion-reduce:animate-none" aria-hidden="true" />
      {t('common.loading')}
    </div>
  )
}
