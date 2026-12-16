// How long real reports take, worked out from their status history. These are
// the project's SDG measures: how quickly people get an answer and a clean-up.

const HOUR = 60 * 60 * 1000

const timeOf = (report, statuses, method = 'find') => {
  const change = report.history[method]((c) => statuses.includes(c.status))
  return change && new Date(change.changedAt).getTime()
}

// The middle value: one very slow report does not distort it, as an average would.
export function median(values) {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

// Reports still waiting are not in the two medians, so they are shown
// separately as the longest current wait. Times are in milliseconds.
export function responseTimes(reports, now = Date.now()) {
  const sent = (r) => new Date(r.createdAt).getTime()
  const elapsed = (list, ...which) =>
    list
      .map((r) => [sent(r), timeOf(r, ...which)])
      .filter(([, end]) => end)
      .map(([start, end]) => end - start)
  const decisions = elapsed(reports, ['verified', 'rejected'])
  // A site a resident called "not clean" counts only once it is cleaned again.
  const cleanUps = elapsed(reports.filter((r) => r.status === 'resolved'), ['resolved'], 'findLast')
  const waiting = reports.filter((r) => !['rejected', 'resolved'].includes(r.status)).map((r) => now - sent(r))
  return {
    decision: { time: median(decisions), count: decisions.length },
    cleanUp: { time: median(cleanUps), count: cleanUps.length },
    waiting: { time: waiting.length ? Math.max(...waiting) : null, count: waiting.length },
  }
}

// Splits a duration into the unit people would use when speaking.
export function readableDuration(ms) {
  if (ms < HOUR) return { unit: 'minutes', value: Math.max(1, Math.round(ms / 60_000)) }
  if (ms < 48 * HOUR) return { unit: 'hours', value: Math.round(ms / HOUR) }
  return { unit: 'days', value: Math.round(ms / (24 * HOUR)) }
}

// The calendar day in Bangladesh (always UTC+6), as YYYY-MM-DD. Using UTC
// would put reports sent before 6 a.m. on the previous day.
export const dhakaDay = (iso) => new Date(new Date(iso).getTime() + 6 * HOUR).toISOString().slice(0, 10)
