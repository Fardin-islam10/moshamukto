// API calls for signed-in staff (backend/app/routers/staff.py).

import { ApiError, request } from './api.js'
import { getAccessToken } from './auth.js'

async function staffRequest(path, { method = 'GET', body, asBlob } = {}) {
  let token
  try {
    token = await getAccessToken()
  } catch {
    throw new ApiError('unreachable')
  }
  if (!token) throw new ApiError('not_signed_in')
  const isForm = body instanceof FormData // the browser sets its content type itself
  return request(`/api/v1/staff${path}`, {
    method,
    asBlob,
    headers: { Authorization: `Bearer ${token}`, ...(body && !isForm && { 'Content-Type': 'application/json' }) },
    body: isForm ? body : body && JSON.stringify(body),
  })
}

// The shared screens identify a report by its readable number (DW-1001).
// `key` is the id the API needs.
const toReport = ({ id, reference, ...rest }) => ({ ...rest, id: reference, key: id, aiSuggestion: null })

export const getMe = () => staffRequest('/me')
export const getOfficers = () => staffRequest('/officers')
export const getReports = async () => (await staffRequest('/reports')).map(toReport)
export const getPhoto = (key) => staffRequest(`/reports/${key}/photo`, { asBlob: true })

export const reviewReport = async (key, status, note) =>
  toReport(await staffRequest(`/reports/${key}/reviews`, { method: 'POST', body: { status, note } }))

export const assignAction = async (key, { actionType, assignedTo }) =>
  toReport(await staffRequest(`/reports/${key}/actions`, { method: 'POST', body: { actionType, assignedTo } }))

export const startAction = async (actionId) =>
  toReport(await staffRequest(`/actions/${actionId}`, { method: 'PATCH', body: { status: 'in_progress' } }))

export async function finishAction(actionId, photo) {
  const body = new FormData()
  body.append('photo', photo, 'after.jpg')
  return toReport(await staffRequest(`/actions/${actionId}/finish`, { method: 'POST', body }))
}

export const getResidentPhoto = (cleanUpId) => staffRequest(`/resident-clean-ups/${cleanUpId}/photo`, { asBlob: true })

// `decision` is 'confirmed' or 'not_enough'.
export const decideCleanUp = async (cleanUpId, decision) =>
  toReport(await staffRequest(`/resident-clean-ups/${cleanUpId}/decision`, { method: 'POST', body: { decision } }))

// `of` is the key of the main report, or null to separate them again.
export const joinReports = async (key, of) =>
  toReport(await staffRequest(`/reports/${key}/duplicate`, { method: 'POST', body: { of } }))

export const getAfterPhoto = (actionId) => staffRequest(`/actions/${actionId}/photo`, { asBlob: true })
