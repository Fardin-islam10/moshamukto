// Run with: npm test

import assert from 'node:assert/strict'
import test from 'node:test'
import { clockOf, moveDates, targetResults } from './cleanUpClock.js'

const sent = (status = 'verified', more = {}) => ({ status, createdAt: '2026-12-10T05:00:00Z', ...more })
const cleaned = (day) => sent('resolved', { actions: [{ completedAt: `${day}T05:00:00Z` }] })

test('the seventh day still counts, the eighth is overdue', () => {
  assert.deepEqual(clockOf(sent(), '2026-12-10'), { state: 'waiting', days: 0, daysLeft: 7, deadline: '2026-12-17' })
  assert.deepEqual(clockOf(sent(), '2026-12-17'), { state: 'waiting', days: 7, daysLeft: 0, deadline: '2026-12-17' })
  assert.deepEqual(clockOf(sent(), '2026-12-18'), { state: 'overdue', days: 8, daysLeft: -1, deadline: '2026-12-17' })
})

test('the clock stops on the day of the clean-up', () => {
  assert.deepEqual([clockOf(cleaned('2026-12-17'), '2027-01-01').state, clockOf(cleaned('2026-12-17'), '2027-01-01').days], ['on_time', 7])
  assert.equal(clockOf(cleaned('2026-12-18'), '2027-01-01').state, 'late')
})

test('the day before a clean-up can be replayed', () => {
  assert.equal(clockOf(cleaned('2026-12-13'), '2026-12-12').state, 'waiting')
  assert.equal(clockOf(cleaned('2026-12-13'), '2026-12-13').state, 'on_time')
})

test('the public map and the staff pages give the same answer', () => {
  // 1 a.m. on 14 December in Dhaka is still 13 December in UTC.
  const staff = sent('verified', { createdAt: '2026-12-13T19:00:00Z' })
  const onMap = { status: 'verified', reportedOn: '2026-12-14', cleanedOn: null }
  assert.deepEqual(clockOf(staff, '2026-12-20'), clockOf(onMap, '2026-12-20'))
})

test('a site that was not clean keeps its first clock', () => {
  const reopened = sent('verified', { actions: [{ completedAt: '2026-12-12T05:00:00Z', residentAnswer: 'not_clean' }] })
  assert.equal(clockOf(reopened, '2026-12-19').state, 'overdue')
})

test('rejected reports and missing dates have no clock', () => {
  assert.equal(clockOf(sent('rejected')), null)
  assert.equal(clockOf({ status: 'verified' }), null)
  assert.equal(clockOf(sent('resolved')), null)
})

test('a confirmed site still open after day 7 counts as missed', () => {
  const reports = [cleaned('2026-12-12'), cleaned('2026-12-19'), sent(), sent('submitted'), sent('rejected')]
  assert.deepEqual(targetResults(reports, '2026-12-20'), { met: 1, total: 3, overdue: 1, waiting: 0 })
  assert.deepEqual(targetResults([sent()], '2026-12-11'), { met: 0, total: 0, overdue: 0, waiting: 1 })
})

test('moving sample dates keeps the gaps between them', () => {
  const [moved] = moveDates([cleaned('2026-12-13')], '2026-12-10', '2027-01-10')
  assert.equal(moved.createdAt, '2027-01-10T05:00:00.000Z')
  assert.equal(clockOf(moved, '2027-02-01').days, 3)
})
