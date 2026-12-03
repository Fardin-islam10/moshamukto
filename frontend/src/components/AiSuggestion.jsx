import { Bot } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'

// Shows the MOCK AI suggestion from the sample data. No model exists yet
// (architecture §8), so every suggestion carries the demo label.
export default function AiSuggestion({ suggestion }) {
  const { t, formatNumber } = useTranslation()

  let body
  if (!suggestion) body = t('ai.none')
  else if (suggestion.abstained) body = t('ai.abstained')
  else
    body = t('ai.suggestion', {
      label: t(`aiLabel.${suggestion.label}`),
      confidence: formatNumber(Math.round(suggestion.confidence * 100)),
    })

  return (
    <div className="rounded-xl border border-dashed border-violet-300 bg-violet-50 p-4 dark:border-violet-400/30 dark:bg-violet-400/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-semibold text-violet-900 dark:text-violet-200">
          <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t('ai.title')}
        </p>
        <span className="rounded-full bg-violet-200/60 px-2 py-0.5 text-[11px] font-semibold text-violet-900 dark:bg-violet-400/20 dark:text-violet-200">
          {t('ai.demoLabel')}
        </span>
      </div>
      <p className="mt-1.5 text-slate-800 dark:text-slate-200">{body}</p>
    </div>
  )
}
