// Distances between reports, and the officers' route for today.

import { clockOf } from './cleanUpClock.js'

export const NEARBY_METRES = 50

// Accurate enough for places a few kilometres apart.
export function metresBetween(a, b) {
  const north = (a.lat - b.lat) * 110_540
  const east = (a.lng - b.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180)
  return Math.hypot(north, east)
}

// Other reports that may be about the same place, closest first.
export function nearbyReports(report, reports) {
  return reports
    .filter((other) => other.id !== report.id && other.status !== 'rejected')
    .map((other) => ({ report: other, metres: Math.round(metresBetween(report, other)) }))
    .filter(({ metres }) => metres <= NEARBY_METRES)
    .sort((a, b) => a.metres - b.metres)
}

// Google Maps on a phone accepts three stops and a destination.
const STOPS = 4

// The confirmed sites with the least time left, starting with the most urgent
// and then always going to the nearest one.
export function todaysRoute(reports, on) {
  const urgent = reports
    .filter((r) => ['verified', 'action_assigned'].includes(r.status))
    .sort((a, b) => clockOf(a, on).daysLeft - clockOf(b, on).daysLeft)
    .slice(0, STOPS)
  const route = urgent.splice(0, 1)
  while (urgent.length > 0) {
    urgent.sort((a, b) => metresBetween(route.at(-1), a) - metresBetween(route.at(-1), b))
    route.push(urgent.shift())
  }
  return route
}

// Starts from wherever the officer is. https://developers.google.com/maps/documentation/urls
export function routeLink(route) {
  const point = ({ lat, lng }) => `${lat},${lng}`
  const query = new URLSearchParams({ api: '1', destination: point(route.at(-1)) })
  if (route.length > 1) query.set('waypoints', route.slice(0, -1).map(point).join('|'))
  return `https://www.google.com/maps/dir/?${query}`
}
