// Regenerates src/data/sampleReports.json (synthetic data only, fixed seed).
// Usage: node scripts/generate-sample-data.mjs src/data/sampleReports.json
import { writeFileSync } from 'node:fs'

let seed = 42
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

const areas = [
  { id: 'mirpur', name: { en: 'Mirpur', bn: 'মিরপুর' }, lat: 23.8069, lng: 90.3687 },
  { id: 'dhanmondi', name: { en: 'Dhanmondi', bn: 'ধানমন্ডি' }, lat: 23.7461, lng: 90.3742 },
  { id: 'mohammadpur', name: { en: 'Mohammadpur', bn: 'মোহাম্মদপুর' }, lat: 23.7662, lng: 90.3589 },
  { id: 'uttara', name: { en: 'Uttara', bn: 'উত্তরা' }, lat: 23.8759, lng: 90.3795 },
  { id: 'gulshan', name: { en: 'Gulshan', bn: 'গুলশান' }, lat: 23.7925, lng: 90.4078 },
  { id: 'lalbagh', name: { en: 'Lalbagh', bn: 'লালবাগ' }, lat: 23.7189, lng: 90.3881 },
]

const notes = {
  container: ['Several plastic buckets collecting rainwater behind the market.', 'বাড়ির পাশে খোলা ড্রামে পানি জমে আছে।', 'Coconut shells and cups with water near a tea stall.'],
  tyre: ['Old tyres stacked on an empty plot, water inside.', 'Tyres left beside the garage after the rain.'],
  construction: ['Water in the foundation pit of a construction site.', 'নির্মাণাধীন ভবনের বেসমেন্টে পানি জমেছে।'],
  drain: ['Blocked drain with standing water for about a week.', 'Drain beside the school is not flowing.'],
  rooftop: ['Water pooled on the roof next door.', 'Flower tubs on a rooftop garden with stagnant water.'],
  other: ['Broken fridge dumped in a lane, holding water.', ''],
}

const plan = [
  ...Array(5).fill('submitted'),
  ...Array(4).fill('under_review'),
  ...Array(2).fill('needs_follow_up'),
  ...Array(4).fill('verified'),
  ...Array(3).fill('action_assigned'),
  ...Array(2).fill('rejected'),
  ...Array(4).fill('resolved'),
]
const siteTypes = ['container', 'tyre', 'construction', 'drain', 'rooftop', 'other']
const actionTypes = ['clean_up', 'larvicide', 'follow_up']

const start = Date.UTC(2026, 10, 18, 3, 0) // 18 Nov 2026
const reports = plan.map((status, i) => {
  const area = areas[i % areas.length]
  const siteType = siteTypes[Math.floor(rand() * siteTypes.length)]
  const options = notes[siteType]
  const created = new Date(start + Math.floor(rand() * 14 * 24 * 60) * 60000)
  const report = {
    id: `DW-${1001 + i}`,
    lat: +(area.lat + (rand() - 0.5) * 0.02).toFixed(5),
    lng: +(area.lng + (rand() - 0.5) * 0.02).toFixed(5),
    siteType,
    description: options[Math.floor(rand() * options.length)],
    status,
    area: area.id,
    createdAt: created.toISOString(),
    hasPhoto: true,
    aiSuggestion: null,
    actions: [],
  }
  // Mock AI output — labelled "Demo — not a real model output" in the UI.
  const r = rand()
  if (r < 0.15) report.aiSuggestion = { label: null, confidence: +(0.3 + rand() * 0.2).toFixed(2), abstained: true }
  else if (status === 'rejected') report.aiSuggestion = { label: i % 2 ? 'not_a_breeding_site' : 'unclear_image', confidence: +(0.6 + rand() * 0.2).toFixed(2), abstained: false }
  else report.aiSuggestion = { label: siteType, confidence: +(0.6 + rand() * 0.35).toFixed(2), abstained: false }

  if (status === 'action_assigned' || status === 'resolved') {
    const actionStatus = status === 'resolved' ? 'done' : i % 2 ? 'in_progress' : 'assigned'
    const assignedAt = new Date(created.getTime() + 2 * 86400000)
    report.actions.push({
      id: `A-${1001 + i}`,
      actionType: actionTypes[i % actionTypes.length],
      assignedTo: `officer-${(i % 3) + 1}`,
      status: actionStatus,
      createdAt: assignedAt.toISOString(),
      completedAt: actionStatus === 'done' ? new Date(assignedAt.getTime() + 86400000).toISOString() : null,
    })
  }
  return report
})

const out = {
  _notice: 'SYNTHETIC SAMPLE DATA created by Team CODEVANCE for the hackathon prototype. Not real reports, people, locations of real breeding sites or dengue cases. Coordinates are random points near area centres.',
  areas: areas.map(({ id, name, lat, lng }) => ({ id, name, centre: [lat, lng] })),
  reports,
}
writeFileSync(process.argv[2], JSON.stringify(out, null, 2) + '\n')
console.log(`wrote ${reports.length} reports`)
