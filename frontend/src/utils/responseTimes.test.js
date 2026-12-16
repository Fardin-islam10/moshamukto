// Run with: npm test

import assert from 'node:assert/strict'
import test from 'node:test'
import { dhakaDay, median, readableDuration, responseTimes } from './responseTimes.js'

const HOUR = 3_600_000
const START = Date.parse('2026-12-14T00:00:00Z')
const at = (hours) => new Date(START + hours * HOUR).toISOString()

// report(['verified', 2], ['resolved', 10]) was sent at hour 0.
const report = (...changes) => ({
  createdAt: at(0),
  status: changes.at(-1)?.[0] ?? 'submitted',
  history: [{ status: 'submitted', changedAt: at(0) }, ...changes.map(([status, h]) => ({ status, changedAt: at(h) }))],
})

test('median is not distorted by one very slow report', () => {
  assert.equal(median([]), null)
  assert.equal(median([5]), 5)
  assert.equal(median([1, 3]), 2)
  assert.equal(median([1000, 1, 2]), 2)
})

test('decision time counts both verified and rejected reports', () => {
  const { decision } = responseTimes([report(['verified', 2]), report(['rejected', 4]), report(['under_review', 1])], START)
  assert.deepEqual(decision, { time: 3 * HOUR, count: 2 })
})

test('decision time uses the decision, not later steps', () => {
  const { decision, cleanUp } = responseTimes([report(['verified', 2], ['action_assigned', 5], ['resolved', 30])], START)
  assert.equal(decision.time, 2 * HOUR)
  assert.deepEqual(cleanUp, { time: 30 * HOUR, count: 1 })
})

test('a site that was not clean counts only after the second clean-up', () => {
  const reopened = [['verified', 2], ['resolved', 10], ['verified', 12]]
  assert.equal(responseTimes([report(...reopened)], START).cleanUp.count, 0)
  const { decision, cleanUp } = responseTimes([report(...reopened, ['action_assigned', 13], ['resolved', 20])], START)
  assert.equal(decision.time, 2 * HOUR)
  assert.deepEqual(cleanUp, { time: 20 * HOUR, count: 1 })
})

test('longest wait ignores finished reports', () => {
  const { waiting } = responseTimes([report(), report(['verified', 1]), report(['rejected', 1]), report(['resolved', 1])], START + 9 * HOUR)
  assert.deepEqual(waiting, { time: 9 * HOUR, count: 2 })
})

test('nothing to measure gives empty values, not zero', () => {
  const none = { time: null, count: 0 }
  assert.deepEqual(responseTimes([]), { decision: none, cleanUp: none, waiting: none })
})

test('durations use a natural unit', () => {
  assert.deepEqual(readableDuration(5_000), { unit: 'minutes', value: 1 })
  assert.deepEqual(readableDuration(59 * 60_000), { unit: 'minutes', value: 59 })
  assert.deepEqual(readableDuration(47 * HOUR), { unit: 'hours', value: 47 })
  assert.deepEqual(readableDuration(72 * HOUR), { unit: 'days', value: 3 })
})

test('early-morning reports belong to the same day in Dhaka', () => {
  assert.equal(dhakaDay('2026-12-13T19:00:00Z'), '2026-12-14') // 1 a.m. on 14 December
  assert.equal(dhakaDay('2026-12-14T17:59:00Z'), '2026-12-14')
})
