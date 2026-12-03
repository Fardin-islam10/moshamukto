import { useTranslation } from '../hooks/useTranslation.js'
import { LANGUAGES } from '../utils/constants.js'

// English / বাংলা toggle. Each language name is shown in its own script,
// so people can find their language whichever one is active.
export default function LanguageSwitcher({ className = '' }) {
  const { language, setLanguage, t } = useTranslation()

  return (
    <div
      role="group"
      aria-label={t('language.switcherLabel')}
      className={`inline-flex h-10 shrink-0 items-center rounded-xl border border-slate-200 bg-white p-1 dark:border-navy-700 dark:bg-navy-900 ${className}`}
    >
      {LANGUAGES.map((code) => {
        const active = code === language
        return (
          <button
            key={code}
            type="button"
            lang={code}
            onClick={() => setLanguage(code)}
            aria-pressed={active}
            className={`h-8 rounded-lg px-2.5 text-sm font-medium transition-colors ${
              active
                ? 'bg-navy-950 text-white dark:bg-teal-500 dark:text-navy-950'
                : 'text-slate-600 hover:text-navy-950 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {t(`language.${code}`)}
          </button>
        )
      })}
    </div>
  )
}
