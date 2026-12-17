// Run with: npm test

import assert from 'node:assert/strict'
import test from 'node:test'
import { metresBetween, nearbyReports, routeLink, todaysRoute } from './places.js'

const at = (id, lat, lng, more = {}) => ({ id, lat, lng, status: 'verified', createdAt: '2026-12-15T05:00:00Z', ...more })

test('distance is close to the real one', () => {
  // 0.001 degrees north is about 111 m; in Dhaka, 0.001 degrees east is about 102 m.
  assert.ok(Math.abs(metresBetween(at('a', 23.79, 90.39), at('b', 23.791, 90.39)) - 111) < 2)
  assert.ok(Math.abs(metresBetween(at('a', 23.79, 90.39), at('b', 23.79, 90.391)) - 102) < 2)
})

test('nearby reports are closest first, without itself or rejected ones', () => {
  const me = at('me', 23.79, 90.39)
  const list = [me, at('far', 23.792, 90.39), at('b', 23.7903, 90.39), at('a', 23.7901, 90.39), at('no', 23.79, 90.39, { status: 'rejected' })]
  assert.deepEqual(nearbyReports(me, list).map((n) => n.report.id), ['a', 'b'])
})

test('the route starts at the most urgent site, then goes to the nearest', () => {
  const list = [
    at('near', 23.71, 90.39),
    at('urgent', 23.7, 90.39, { createdAt: '2026-12-01T05:00:00Z' }),
    at('farthest', 23.9, 90.39),
    at('middle', 23.75, 90.39, { status: 'action_assigned' }),
    at('done', 23.7, 90.39, { status: 'resolved' }),
    at('unchecked', 23.7, 90.39, { status: 'submitted' }),
  ]
  assert.deepEqual(todaysRoute(list, '2026-12-18').map((r) => r.id), ['urgent', 'near', 'middle', 'farthest'])
})

test('a route has at most four sites, chosen by time left', () => {
  const list = ['11', '12', '13', '14', '15', '16'].map((day) => at(day, 23.7, 90.39, { createdAt: `2026-12-${day}T05:00:00Z` }))
  assert.deepEqual(todaysRoute(list, '2026-12-18').map((r) => r.id).sort(), ['11', '12', '13', '14'])
  assert.deepEqual(todaysRoute([]), [])
})

test('the link holds the stops in order', () => {
  const link = new URL(routeLink([at('a', 1, 2), at('b', 3, 4), at('c', 5, 6)]))
  assert.equal(link.searchParams.get('waypoints'), '1,2|3,4')
  assert.equal(link.searchParams.get('destination'), '5,6')
  assert.equal(new URL(routeLink([at('a', 1, 2)])).searchParams.get('waypoints'), null)
})
