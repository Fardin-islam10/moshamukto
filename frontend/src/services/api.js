// Calls to the MoshaMukto API (backend/README.md).

// The address is public, so it can live here. VITE_API_URL overrides it.
const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? 'https://moshamukto-api.onrender.com' : 'http://localhost:8000')

// Long enough for the free server to wake up and then receive a photo.
const TIMEOUT_MS = 90_000

// `code` is a short machine-readable reason. Pages translate it.
export class ApiError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

export async function request(path, { asBlob, ...options } = {}) {
  let response
  try {
    response = await fetch(API_URL + path, { signal: AbortSignal.timeout(TIMEOUT_MS), ...options })
  } catch {
    // No connection, or the server did not answer in time.
    throw new ApiError('unreachable')
  }
  if (asBlob && response.ok) return response.blob()
  const body = await response.json().catch(() => null)
  if (response.ok && body !== null) return body
  throw new ApiError(typeof body?.detail === 'string' ? body.detail : 'unexpected')
}

// The free server sleeps when idle. Pages that will need it call this early.
export function wakeServer() {
  request('/health').catch(() => {
    /* only a head start: the real request reports any problem */
  })
}

// Opening the report form also wakes the separate photo screening service.
export function wakeForReport() {
  request('/wake', { method: 'POST' }).catch(() => {
    /* only a head start */
  })
}

// Asks the AI about a photo before the report is sent. Nothing is saved.
// Returns 'accepted', 'rejected' or 'not_screened'. A failed check never blocks
// the resident: the server checks the photo again when the report is sent.
export async function checkPhoto(photo) {
  const form = new FormData()
  form.append('photo', photo, 'photo.jpg')
  try {
    return (await request('/api/v1/photos/check', { method: 'POST', body: form })).result
  } catch {
    return 'not_screened'
  }
}

// Returns { reference, trackingCode, status, createdAt }.
export function submitReport({ photo, siteType, lat, lng, area, description }) {
  const form = new FormData()
  form.append('photo', photo, 'photo.jpg')
  form.append('siteType', siteType)
  form.append('lat', lat)
  form.append('lng', lng)
  if (area) form.append('area', area)
  form.append('description', description)
  return request('/api/v1/reports', { method: 'POST', body: form })
}

// Returns { reference, siteType, area, status, createdAt, history, cleanUp }.
// The code goes in the body, so it never appears in a web address.
export const trackReport = (trackingCode) => withCode('', { trackingCode })

// The photo an officer took after the clean-up.
export const getCleanUpPhoto = (trackingCode) => withCode('/photo', { trackingCode }, true)

// `answer` is 'clean' or 'not_clean'. Returns the report as it is afterwards.
export const answerCleanUp = (trackingCode, answer) => withCode('/answer', { trackingCode, answer })

function withCode(path, body, asBlob = false) {
  return request(`/api/v1/track${path}`, {
    method: 'POST',
    asBlob,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

// Verified reports with positions already rounded by the server.
// Returns [{ lat, lng, siteType, area, status, isSample }].
export function getVerifiedReports() {
  return request('/api/v1/map')
}
