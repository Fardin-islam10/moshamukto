import { AlarmClock, CircleCheck } from 'lucide-react'
import { useTranslation } from '../hooks/useTranslation.js'
import { clockOf, TARGET_DAYS } from '../utils/cleanUpClock.js'

// Shows one report's 7-day clean-up clock: ClockBadge in lists, CleanUpClock
// where there is room to explain it. Both show nothing for rejected reports.

const TONES = {
  waiting: { text: 'text-amber-900 dark:text-amber-200', box: 'bg-amber-500/10', bar: 'bg-amber-500' },
  overdue: { text: 'text-rose-800 dark:text-rose-300', box: 'bg-rose-600/10', bar: 'bg-rose-600 dark:bg-rose-500' },
  on_time: { text: 'text-green-800 dark:text-green-300', box: 'bg-green-600/10', bar: 'bg-green-600 dark:bg-green-500' },
  late: { text: 'text-slate-700 dark:text-slate-300', box: 'bg-slate-500/10', bar: 'bg-slate-500' },
}

// "One day" and "no days" need words of their own in both languages.
function useClockText() {
  const { t, formatNumber } = useTranslation()
  return ({ state, days, daysLeft }) => {
    const [what, n] = state === 'waiting' ? ['left', daysLeft] : state === 'overdue' ? ['over', -daysLeft] : ['cleaned', days]
    return t(`clock.${what}.${n === 0 ? 'none' : n === 1 ? 'one' : 'many'}`, { n: formatNumber(n) })
  }
}

export function ClockBadge({ report }) {
  const text = useClockText()
  const clock = clockOf(report)
  if (!clock) return null
  const tone = TONES[clock.state]
  const Icon = clock.daysLeft === null ? CircleCheck : AlarmClock
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${tone.box} ${tone.text}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {text(clock)}
    </span>
  )
}

export default function CleanUpClock({ report, className = '' }) {
  const { t, formatDate } = useTranslation()
  const text = useClockText()
  const clock = clockOf(report)
  if (!clock) return null
  const tone = TONES[clock.state]
  const Icon = clock.daysLeft === null ? CircleCheck : AlarmClock
  return (
    <div className={`rounded-xl p-4 text-sm ${tone.box} ${className}`}>
      <p className={`flex items-center gap-2 text-lg font-bold ${tone.text}`}>
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        {text(clock)}
      </p>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {Array.from({ length: TARGET_DAYS }, (_, i) => (
          <span key={i} className={`h-2 flex-1 rounded-sm ${i < clock.days ? tone.bar : 'bg-slate-300/70 dark:bg-navy-700'}`} />
        ))}
      </div>
      <p className="mt-2">{t(`clock.detail.${clock.state}`, { date: formatDate(clock.deadline, { day: 'numeric', month: 'long' }) })}</p>
    </div>
  )
}
