// Work priority for the review and action queue.
//
// This is a simple, visible OPERATIONAL rule: how urgently a report needs
// staff attention, based only on its status and how long it has waited.
// It is NOT a health-risk score and says nothing about dengue risk.
// The explainable Area Attention Indicator (F10) is a research item.

const DAY = 24 * 60 * 60 * 1000

export const PRIORITIES = ['high', 'medium', 'low']

export function daysWaiting(report, now = Date.now()) {
  return Math.max(0, Math.floor((now - new Date(report.createdAt).getTime()) / DAY))
}

export function priorityOf(report, now = Date.now()) {
  const days = daysWaiting(report, now)
  switch (report.status) {
    case 'verified':
      return 'high' // a confirmed potential site with no action yet
    case 'needs_follow_up':
      return days > 7 ? 'high' : 'medium'
    case 'submitted':
    case 'under_review':
      return days > 7 ? 'high' : days > 3 ? 'medium' : 'low'
    case 'action_assigned':
      return days > 10 ? 'medium' : 'low'
    default:
      return null // resolved or rejected: no further work
  }
}

export const PRIORITY_STYLES = {
  high: 'bg-coral-600/10 text-coral-600 ring-coral-600/30 dark:bg-coral-400/15 dark:text-coral-400 dark:ring-coral-400/30',
  medium: 'bg-amber-500/10 text-amber-800 ring-amber-600/30 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/30',
  low: 'bg-slate-500/10 text-slate-700 ring-slate-500/30 dark:bg-slate-400/15 dark:text-slate-300 dark:ring-slate-400/30',
}
