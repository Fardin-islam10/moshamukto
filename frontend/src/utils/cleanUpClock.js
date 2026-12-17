// The 7-day clean-up clock.
//
// The US CDC says an Aedes egg takes about 7 to 10 days to become an adult
// mosquito, so the target is to clean every site within 7 days of the report:
// https://www.cdc.gov/mosquitoes/about/life-cycle-of-aedes-mosquitoes.html
// It is a target for the work. Nobody knows when the water collected, so it is
// NOT a prediction that mosquitoes have hatched.
//
// Whole days in Bangladesh are counted, because the public map knows only the
// day of a report, and every page must show the same number.

import { dhakaDay } from './responseTimes.js'

export const TARGET_DAYS = 7
const DAY = 24 * 60 * 60 * 1000

const dayOf = (value) => (value.length === 10 ? value : dhakaDay(value))
const between = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY)
export const today = (now = Date.now()) => dhakaDay(new Date(now).toISOString())

export const reportedAt = (report) => report.createdAt ?? report.reportedOn ?? null

export function cleanedAt(report) {
  if (report.status !== 'resolved') return null
  return (
    report.cleanedOn ??
    report.history?.findLast((change) => change.status === 'resolved')?.changedAt ??
    report.actions?.at(-1)?.completedAt ??
    null
  )
}

// state: 'waiting' or 'overdue' while the site is open, 'on_time' or 'late' once
// it is clean. Null when there is nothing to count, such as a rejected report.
// A day in the past can be given for `on`, to replay how the map looked then.
export function clockOf(report, on = today()) {
  const start = reportedAt(report)
  if (!start || report.status === 'rejected') return null
  const reported = dayOf(start)
  const deadline = new Date(Date.parse(reported) + TARGET_DAYS * DAY).toISOString().slice(0, 10)
  const cleaned = cleanedAt(report) && dayOf(cleanedAt(report))
  if (report.status === 'resolved' && !cleaned) return null
  if (cleaned && cleaned <= on) {
    const days = between(reported, cleaned)
    return { state: days > TARGET_DAYS ? 'late' : 'on_time', days, daysLeft: null, deadline }
  }
  const days = Math.max(0, between(reported, on))
  return { state: days > TARGET_DAYS ? 'overdue' : 'waiting', days, daysLeft: TARGET_DAYS - days, deadline }
}

const CONFIRMED = ['verified', 'action_assigned', 'resolved']

// How well the target is met, for sites a reviewer has confirmed. A site that is
// still open after day 7 has missed the target, so it counts in the total too.
export function targetResults(reports, on = today()) {
  const count = { waiting: 0, overdue: 0, on_time: 0, late: 0 }
  for (const report of reports) {
    const clock = CONFIRMED.includes(report.status) && clockOf(report, on)
    if (clock) count[clock.state] += 1
  }
  return { met: count.on_time, total: count.on_time + count.late + count.overdue, overdue: count.overdue, waiting: count.waiting }
}

// Moves sample reports by whole days, so they stay recent. Returns a new list.
export function moveDates(reports, from, to) {
  const shift = (iso) => iso && new Date(Date.parse(iso) + between(from, to) * DAY).toISOString()
  return reports.map((report) => ({
    ...report,
    createdAt: shift(report.createdAt),
    actions: report.actions.map((a) => ({ ...a, createdAt: shift(a.createdAt), completedAt: shift(a.completedAt) })),
  }))
}
