// Reports sent from this device, so residents do not lose their tracking codes.
// Only what the list shows is kept: never the photo, note or exact location.

const KEY = 'dw.myReports.v1'

export function loadSavedReports() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(list) ? list.filter((r) => r?.trackingCode && r.reference) : []
  } catch {
    return []
  }
}

// Returns false when the browser does not allow saving (e.g. some private modes).
function store(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

export function rememberReport({ trackingCode, reference, siteType, createdAt }) {
  const others = loadSavedReports().filter((r) => r.trackingCode !== trackingCode)
  return store([{ trackingCode, reference, siteType, createdAt }, ...others])
}

export function forgetReport(trackingCode) {
  const rest = loadSavedReports().filter((r) => r.trackingCode !== trackingCode)
  store(rest)
  return rest
}
