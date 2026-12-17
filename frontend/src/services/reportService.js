// Sample data for the admin area, the sample map and the guided demo.
//
// Every function reads and writes synthetic data in this browser only
// (localStorage). Real reports go through api.js and staffApi.js instead.
//
// Functions are async on purpose, so callers already handle the delays and
// failures a real API will have.

import sample from '../data/sampleReports.json'
import { STATUS_TRANSITIONS } from '../utils/constants.js'
import { moveDates, today } from '../utils/cleanUpClock.js'

const STORAGE_KEY = 'dw.reports.v2'
// The day of the newest sample report. The samples are moved so that this day is
// always yesterday; otherwise every sample would look weeks overdue.
const SAMPLE_DAY = '2026-12-02'

const yesterday = () => today(Date.now() - 24 * 60 * 60 * 1000)
const original = () => moveDates(sample.reports, SAMPLE_DAY, yesterday())

function load() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (stored) return moveDates(stored.reports, stored.day, today())
  } catch {
    /* corrupted or unavailable storage: fall back to the sample data */
  }
  return original()
}

function save(reports) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ day: today(), reports }))
  } catch {
    /* storage full or unavailable: changes last until the page is closed */
  }
  return reports
}

let reports = load()

const now = () => new Date().toISOString()

function findReport(id) {
  const report = reports.find((r) => r.id === id)
  if (!report) throw new Error(`Report ${id} not found`)
  return report
}

function replaceReport(updated) {
  reports = save(reports.map((r) => (r.id === updated.id ? updated : r)))
  return updated
}

export async function getAreas() {
  return sample.areas
}

export async function getReports() {
  return structuredClone(reports)
}

// F1: a citizen submits a report. The photo itself is not stored in the
// prototype; only the fact that one was attached.
export async function createReport({ lat, lng, siteType, description, hasPhoto, area }) {
  const highest = reports.reduce((max, r) => Math.max(max, Number(r.id.replace('DW-', '')) || 0), 1000)
  const report = {
    id: `DW-${highest + 1}`,
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    siteType,
    description: description.trim(),
    status: 'submitted',
    area: area ?? null,
    createdAt: now(),
    hasPhoto: Boolean(hasPhoto),
    aiSuggestion: null, // demo reports are never sent to the real model
    actions: [],
  }
  reports = save([report, ...reports])
  return structuredClone(report)
}

// F4: reviewer decisions. Only transitions allowed by architecture §7 are accepted.
export async function updateReportStatus(id, nextStatus) {
  const report = findReport(id)
  if (!STATUS_TRANSITIONS[report.status]?.includes(nextStatus)) {
    throw new Error(`Cannot move ${id} from ${report.status} to ${nextStatus}`)
  }
  return structuredClone(replaceReport({ ...report, status: nextStatus }))
}

// F5: an officer assigns an action to a verified report.
export async function assignAction(id, { actionType, assignedTo }) {
  const report = findReport(id)
  if (report.status !== 'verified') throw new Error(`Report ${id} is not verified`)
  const action = {
    id: `A-${report.id.replace('DW-', '')}-${report.actions.length + 1}`,
    actionType,
    assignedTo,
    status: 'assigned',
    createdAt: now(),
    completedAt: null,
  }
  return structuredClone(
    replaceReport({ ...report, status: 'action_assigned', actions: [...report.actions, action] }),
  )
}

// F5: action progress. Marking an action done resolves the report.
export async function updateActionStatus(reportId, actionId, nextStatus) {
  const report = findReport(reportId)
  const actions = report.actions.map((a) =>
    a.id === actionId ? { ...a, status: nextStatus, completedAt: nextStatus === 'done' ? now() : null } : a,
  )
  const status = nextStatus === 'done' ? 'resolved' : report.status
  return structuredClone(replaceReport({ ...report, actions, status }))
}

// Restores the original synthetic data set (useful before a demo).
export async function resetDemoData() {
  reports = save(original())
  return structuredClone(reports)
}
