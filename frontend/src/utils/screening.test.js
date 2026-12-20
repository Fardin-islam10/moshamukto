import assert from 'node:assert/strict'
import test from 'node:test'
import { aiAgreement, isSetAside, isUnsure, needsReview, objectKey, percent, screeningOf, shownObjects } from './screening.js'

const report = (status, screening) => ({ status, screening })
const flagged = { flagged: true, threshold: 0.7, detections: [] }
const clear = { flagged: false, threshold: 0.7, detections: [] }

test('flagged and not screened reports go to the review queue', () => {
  assert.equal(needsReview(report('submitted', flagged)), true)
  assert.equal(needsReview(report('submitted', null)), true)
  assert.equal(screeningOf(report('submitted', null)), 'not_screened')
})

test('a photo below the threshold is set aside until a person opens it', () => {
  assert.equal(needsReview(report('submitted', clear)), false)
  assert.equal(isSetAside(report('submitted', clear)), true)
  assert.equal(needsReview(report('under_review', clear)), true)
  assert.equal(isSetAside(report('under_review', clear)), false)
})

test('a doubtful photo waits in its own list until a person opens it', () => {
  const doubt = { flagged: false, threshold: 0.5, detections: [{ confidence: 0.3 }, { confidence: 0.4 }] }
  assert.equal(screeningOf(report('submitted', doubt)), 'unsure')
  assert.equal(isUnsure(report('submitted', doubt)), true)
  assert.equal(isSetAside(report('submitted', doubt)), false)
  assert.equal(needsReview(report('submitted', doubt)), false)
  assert.equal(needsReview(report('under_review', doubt)), true)
  assert.deepEqual(shownObjects(doubt).map((d) => d.confidence), [0.4, 0.3])
})

test('sample reports have no real screening and keep their old place', () => {
  assert.equal(screeningOf({ status: 'submitted' }), null)
  assert.equal(needsReview({ status: 'submitted' }), true)
  assert.equal(needsReview({ status: 'resolved' }), false)
})

test('only objects at or above the threshold explain a flag', () => {
  // The database stores 0.7 as 0.699999988.
  const detections = [{ confidence: 0.4 }, { confidence: 0.7 }, { confidence: 0.9 }]
  assert.deepEqual(shownObjects({ flagged: true, threshold: 0.7, detections }).map((d) => d.confidence), [0.9, 0.7])
})

test('percentages are rounded down and unknown objects get a general name', () => {
  assert.equal(percent(0.6999), 69)
  assert.equal(percent(0.7), 70)
  assert.equal(objectKey('Tire'), 'screening.objects.Tire')
  assert.equal(objectKey('Boat'), 'screening.objects.other')
})

test('only decided reports that the AI flagged count as agreement', () => {
  const decided = (status, screening, ...history) => ({ status, screening, history: history.map((h) => ({ status: h })) })
  const reports = [
    decided('resolved', flagged, 'submitted', 'verified', 'resolved'),
    decided('rejected', flagged, 'submitted', 'rejected'),
    decided('submitted', flagged, 'submitted'),
    decided('verified', null, 'submitted', 'verified'),
  ]
  assert.deepEqual(aiAgreement(reports), { confirmed: 1, decided: 2 })
})
