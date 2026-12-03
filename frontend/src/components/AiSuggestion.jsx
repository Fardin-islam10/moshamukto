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
    <div className="rounded-lg border border-dashed border-violet-300 bg-violet-50 p-3 text-sm">
      <p className="flex items-center gap-1.5 font-semibold text-violet-900">
        <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t('ai.title')}
      </p>
      <p className="mt-1 text-slate-800">{body}</p>
      <p className="mt-1 text-xs font-medium text-violet-800">{t('ai.demoLabel')}</p>
    </div>
  )
}
