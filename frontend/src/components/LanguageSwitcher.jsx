import { Languages } from 'lucide-react'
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
      className={`inline-flex items-center gap-0.5 rounded-lg border border-slate-300 bg-white p-0.5 sm:gap-1 sm:p-1 ${className}`}
    >
      <Languages className="ml-1 hidden h-4 w-4 shrink-0 text-slate-500 sm:block" aria-hidden="true" />
      {LANGUAGES.map((code) => {
        const active = code === language
        return (
          <button
            key={code}
            type="button"
            lang={code}
            onClick={() => setLanguage(code)}
            aria-pressed={active}
            className={`min-h-9 rounded-md px-2 text-sm sm:px-2.5 font-medium transition-colors ${
              active ? 'bg-teal-700 text-white' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t(`language.${code}`)}
          </button>
        )
      })}
    </div>
  )
}
