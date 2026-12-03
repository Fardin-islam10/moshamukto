// Data access layer (architecture §3).
//
// In the prototype every function reads and writes synthetic sample data in
// the browser (localStorage). Nothing is sent to a server. When the planned
// FastAPI backend exists, only this file changes: each function becomes an
// HTTP call with the same name and return shape, and the UI stays the same.
//
// Functions are async on purpose, so callers already handle the delays and
// failures a real API will have.

import sample from '../data/sampleReports.json'
import { STATUS_TRANSITIONS } from '../utils/constants.js'

const STORAGE_KEY = 'dw.reports.v1'

function load() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) return JSON.parse(stored)
  } catch {
    /* corrupted or unavailable storage: fall back to the sample data */
  }
  return structuredClone(sample.reports)
}

function save(reports) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))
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

export async function getReportById(id) {
  return structuredClone(findReport(id))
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
    aiSuggestion: null, // no model exists; new reports never get an AI suggestion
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
  reports = save(structuredClone(sample.reports))
  return structuredClone(reports)
}
