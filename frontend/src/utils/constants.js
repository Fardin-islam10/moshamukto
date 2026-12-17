// Language-neutral values shared by the whole app. These match
// docs/architecture.md §6–§7 exactly; labels come from the translation files.

export const LANGUAGES = ['bn', 'en']
export const DEFAULT_LANGUAGE = 'bn'

export const REPORT_STATUSES = [
  'submitted',
  'under_review',
  'verified',
  'rejected',
  'needs_follow_up',
  'action_assigned',
  'resolved',
]

// Allowed reviewer / officer transitions (architecture §7).
// action_assigned → resolved happens only when the action is marked done.
export const STATUS_TRANSITIONS = {
  submitted: ['under_review'],
  under_review: ['verified', 'rejected', 'needs_follow_up'],
  needs_follow_up: ['verified', 'rejected'],
  verified: ['action_assigned'],
  action_assigned: ['resolved'],
  rejected: [],
  resolved: [],
}

// A resident may clear the place until an officer has the job (backend/app/domain.py).
export const RESIDENT_CLEAN_UP_STATUSES = ['submitted', 'under_review', 'needs_follow_up', 'verified']

// Statuses that still need a reviewer decision.
export const REVIEW_STATUSES = ['submitted', 'under_review', 'needs_follow_up']

export const SITE_TYPES = ['container', 'tyre', 'construction', 'drain', 'rooftop', 'other']

// The planned AI adds two extra labels (architecture §8).
export const AI_LABELS = [...SITE_TYPES, 'not_a_breeding_site', 'unclear_image']

export const ACTION_TYPES = ['clean_up', 'larvicide', 'follow_up', 'other']
export const ACTION_STATUSES = ['assigned', 'in_progress', 'done']

// Colours chosen for at least 4.5:1 contrast with white text.
export const STATUS_COLOURS = {
  submitted: '#475569',
  under_review: '#1d4ed8',
  verified: '#b45309',
  rejected: '#6b7280',
  needs_follow_up: '#7e22ce',
  action_assigned: '#c2410c',
  resolved: '#15803d',
}

// The map shows the state of the 7-day clock, not the status (cleanUpClock.js).
export const MAP_COLOURS = {
  light: { waiting: '#e8700a', overdue: '#be123c', clean: '#0f8f80' },
  dark: { waiting: '#ff9f45', overdue: '#fb4d6d', clean: '#2dd4bf' },
}

// Map centre for the synthetic sample data (Dhaka).
export const MAP_CENTRE = [23.79, 90.39]
export const MAP_ZOOM = 12

// Public views round coordinates to 3 decimal places (about 100 m),
// as described in architecture §11.
export const roundForPublic = (value) => Math.round(value * 1000) / 1000

export const MAX_NOTE_LENGTH = 500
export const MAX_PHOTO_MB = 10

// A box around Bangladesh, matching the API's limits.
export const BANGLADESH_BOUNDS = { south: 20.3, north: 26.8, west: 87.9, east: 92.8 }
