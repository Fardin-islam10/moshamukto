import { useTranslation } from '../hooks/useTranslation.js'

// One numbered step of the report form.
export default function FormStep({ n, title, required, children }) {
  const { t, formatNumber } = useTranslation()
  return (
    <fieldset className="card p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-950 text-sm font-semibold text-white dark:bg-teal-500 dark:text-navy-950">
          {formatNumber(n)}
        </span>
        <h2 className="font-semibold">
          {title}{' '}
          {required ? (
            <span className="text-coral-600 dark:text-coral-400">*</span>
          ) : (
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400">({t('common.optional')})</span>
          )}
        </h2>
      </div>
      {children}
    </fieldset>
  )
}
