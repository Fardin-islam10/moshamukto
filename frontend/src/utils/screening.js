import { REVIEW_STATUSES } from './constants.js'

// The photo screening model only suggests. These rules decide which list of
// the Action Center a real report appears in, never what happens to it.

// Objects the model knows, as named in its own file.
const KNOWN_OBJECTS = ['Bottle', 'Coconut-Exocarp', 'Drain-Inlet', 'Tire', 'Vase']

export const objectKey = (name) => `screening.objects.${KNOWN_OBJECTS.includes(name) ? name : 'other'}`

// 'flagged' | 'not_flagged' | 'not_screened', or null for sample data.
export function screeningOf(report) {
  if (report.screening === undefined) return null
  if (report.screening === null) return 'not_screened'
  return report.screening.flagged ? 'flagged' : 'not_flagged'
}

// Nobody has opened it, and the model saw nothing above the threshold. Once a
// person starts a review, it moves to the normal queue.
export const isSetAside = (report) => report.status === 'submitted' && screeningOf(report) === 'not_flagged'

// "Not screened" reports stay in the queue: without an AI answer, people decide.
export const needsReview = (report) => REVIEW_STATUSES.includes(report.status) && !isSetAside(report)

// The objects that caused the flag, most confident first.
export const flaggedObjects = ({ detections, threshold }) =>
  detections.filter((d) => d.confidence >= threshold - 1e-6).sort((a, b) => b.confidence - a.confidence)

// How often reviewers confirmed what the AI flagged, among reports they have
// decided. This is checked by people on real photos, unlike the model's test score.
export function aiAgreement(reports) {
  const flagged = reports.filter((r) => screeningOf(r) === 'flagged')
  const confirmed = flagged.filter((r) => r.history.some((change) => change.status === 'verified')).length
  const rejected = flagged.filter((r) => r.status === 'rejected').length
  return { confirmed, decided: confirmed + rejected }
}

// Rounded down, so 69.9% is never shown as 70%.
export const percent = (confidence) => Math.floor(confidence * 100 + 1e-4)
